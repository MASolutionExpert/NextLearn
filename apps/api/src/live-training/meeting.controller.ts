import {
  Controller,
  Ip,
  HttpException,
  Get,
  Post,
  Inject,
  Param,
  Query,
  Body,
  ParseUUIDPipe,
  NotFoundException,
  UseGuards,
  Header,
  BadRequestException,
} from "@nestjs/common";
import { PERMISSIONS, FEATURES } from "@repo/shared";
import { sql } from "drizzle-orm";
import { DatabasePg } from "src/common";
import { DB } from "src/storage/db/db.providers";
import { RequirePermission } from "src/common/decorators/require-permission.decorator";
import { CurrentUser } from "src/common/decorators/user.decorator";
import { PermissionsGuard } from "src/common/guards/permissions.guard";
import { CurrentUserType } from "src/common/types/current-user.type";
import { Public } from "src/common/decorators/public.decorator";
import { RequireFeature } from "src/common/decorators/require-feature.decorator";
import { FeaturesGuard } from "src/common/guards/features.guard";
import { exportQuizReport } from "src/courses/statistics/quiz-report-export";
import { LiveTrainingSessionsService } from "./live-training-sessions/live-training-sessions.service";

@Controller("meetings")
export class MeetingController {
  constructor(
    @Inject(DB) private readonly db: DatabasePg,
    private readonly sessions: LiveTrainingSessionsService,
  ) {}
  private guestLimits = new Map<string, number>();
  private windowStart = 0;
  @Public()
  @Post("guest")
  @Header("Cache-Control", "no-store")
  async guest(
    @Ip() ip: string,
    @Body("token", ParseUUIDPipe) token: string,
    @Body("name") name: unknown,
  ) {
    if (Date.now() - this.windowStart >= 60000) {
      this.windowStart = Date.now();
      this.guestLimits.clear();
    }
    const count = this.guestLimits.get(ip) ?? 0;
    if (count >= 60 || this.guestLimits.size > 20000)
      throw new HttpException("Too many requests", 429);
    this.guestLimits.set(ip, count + 1);
    return { data: await this.sessions.guest(token, name) };
  }
  @Post(":id/invite")
  @Header("Cache-Control", "no-store")
  @UseGuards(FeaturesGuard, PermissionsGuard)
  @RequireFeature({ features: [FEATURES.LIVE_TRAINING] })
  @RequirePermission(PERMISSIONS.LIVE_TRAINING_UPDATE, PERMISSIONS.LIVE_TRAINING_UPDATE_OWN)
  async invite(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: CurrentUserType,
    @Body("action") action: string,
  ) {
    const [row] = await this.db.execute(
      sql`select id,(visibility_scope='all' and not exists(select 1 from live_training_links where live_training_id=t.id) and not exists(select 1 from live_lessons where live_training_id=t.id)) as standalone from live_trainings t where id=${id} and tenant_id=${user.tenantId} and deleted_at is null and delivery_type='online' and (author_id=${user.userId} or ${user.permissions.includes(PERMISSIONS.LIVE_TRAINING_UPDATE)})`,
    );
    if (!row || (!row.standalone && ["enable", "disable"].includes(action)))
      throw new NotFoundException();
    if (action === "enable" || action === "disable")
      await this.sessions.setGuestPolicy(id, action === "enable");
    if (action === "webinar" || action === "interactive") {
      const changed = await this.db.execute(
        sql`update live_trainings set metadata=jsonb_set(metadata,'{webinar}',to_jsonb(${action === "webinar"}::boolean)) where id=${id} and status in ('scheduled','ended') and not exists(select 1 from live_training_sessions where live_training_id=${id} and status in ('waiting','active')) returning id`,
      );
      if (!changed.length) throw new BadRequestException();
    } else if (action === "enable")
      await this.db.execute(
        sql`insert into meeting_invites(training_id) values(${id}) on conflict do nothing`,
      );
    else if (action === "disable")
      await this.db.execute(sql`delete from meeting_invites where training_id=${id}`);
    else if (action !== "read") throw new BadRequestException();
    const [invite] = await this.db.execute(
      sql`select token from meeting_invites where training_id=${id}`,
    );
    const [mode] = await this.db.execute(
      sql`select metadata->'webinar' as webinar from live_trainings where id=${id}`,
    );
    return {
      data: {
        token: row.standalone ? (invite?.token ?? null) : null,
        webinar: mode?.webinar ?? null,
      },
    };
  }
  @Get(":id/attendance")
  @UseGuards(FeaturesGuard, PermissionsGuard)
  @RequireFeature({ features: [FEATURES.LIVE_TRAINING] })
  @RequirePermission(PERMISSIONS.LIVE_TRAINING_READ, PERMISSIONS.MANAGED_GROUP_RESULTS_READ)
  async report(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: CurrentUserType,
    @Query("language") lang: string,
    @Query("sessionId") selected?: string,
    @Query("format") format?: string,
  ) {
    const fa = lang === "fa",
      language = fa ? "fa" : "en";
    const list = await this.sessions.getSessions(id, language, user);
    const sessions = list
      .filter((x) => x.startedAt && x.status !== "failed")
      .map((x) => ({
        id: x.id,
        start: x.startedAt,
        end: x.endedAt,
        title: fa ? "جلسه" : "Session",
      }));
    const s = selected ? sessions.find((x) => x.id === selected) : sessions[0];
    if (!s) {
      if (selected || format) throw new NotFoundException();
      return { data: { sessions, sections: [] } };
    }
    const detail = await this.sessions.getSession(id, s.id, language, user);
    const people = new Map<
      string,
      { name: string; role: string; visits: [string, string | null][] }
    >();
    if (
      !user.permissions.includes(PERMISSIONS.MANAGED_GROUP_RESULTS_READ) ||
      user.permissions.includes(PERMISSIONS.LIVE_TRAINING_READ)
    ) {
      const learners = await this.db.execute<{ id: string; name: string }>(
        sql`select distinct u.id,concat_ws(' ',u.first_name,u.last_name) as name from live_training_links l join student_courses sc on sc.course_id=l.entity_id and sc.tenant_id=l.tenant_id join users u on u.id=sc.student_id and u.tenant_id=sc.tenant_id where l.entity_type='course' and l.live_training_id=${id} and l.tenant_id=${user.tenantId} and sc.status='enrolled' and u.deleted_at is null and (sc.enrolled_at is null or sc.enrolled_at<=coalesce(${s.end}::timestamptz,now())) order by name`,
      );
      for (const u of learners) people.set(u.id, { name: u.name, role: "student", visits: [] });
      const guests = await this.db.execute<{
        identity: string;
        name: string;
        joined: string;
        departed: string | null;
      }>(
        sql`select identity,name,joined,departed from meeting_visits where session_id=${s.id} and joined is not null`,
      );
      for (const g of guests)
        people.set(g.identity, {
          name: g.name + " (Guest)",
          role: "guest",
          visits: [[g.joined, g.departed]],
        });
    }
    for (const p of detail.participants)
      if (p.intervals.length)
        people.set(p.user.id, {
          name: p.user.fullName ?? "—",
          role: p.role,
          visits: p.intervals.map((i) => [i.joinedAt, i.leftAt]),
        });
    const summary: (string | number)[][] = [],
      intervals: (string | number)[][] = [];
    const iso = (v: string | null) => (v ? new Date(v).toISOString() : "—");
    for (const [uid, p] of people) {
      const visits = p.visits.sort((a, b) => Date.parse(a[0]) - Date.parse(b[0]));
      let total = 0;
      for (const [start, end] of visits) {
        const seconds = Math.max(
          0,
          Math.floor(
            ((end || s.end ? Date.parse((end || s.end)!) : Date.now()) - Date.parse(start)) / 1000,
          ),
        );
        total += seconds;
        intervals.push([p.name, p.role, iso(start), iso(end || s.end), seconds, uid, s.id]);
      }
      summary.push([
        p.name,
        visits.length
          ? fa
            ? "حاضر"
            : "Present"
          : s.end
            ? fa
              ? "غایب"
              : "Absent"
            : fa
              ? "هنوز وارد نشده"
              : "Pending",
        visits.length,
        iso(visits[0]?.[0]),
        iso(visits.length ? visits.at(-1)?.[1] || s.end : null),
        total,
        uid,
        p.role,
        s.id,
      ]);
    }
    const report = {
      fa,
      title: (fa ? "حضور و غیاب" : "Attendance") + " · " + iso(s.start),
      sections: [
        {
          title: fa ? "حضور و غیاب" : "Attendance",
          columns: fa
            ? [
                "نام",
                "وضعیت",
                "دفعات ورود",
                "اولین ورود UTC",
                "آخرین خروج UTC",
                "مدت (ثانیه)",
                "شناسه",
                "نقش",
                "جلسه",
              ]
            : [
                "Name",
                "Status",
                "Visits",
                "First join UTC",
                "Last exit UTC",
                "Seconds",
                "ID",
                "Role",
                "Session",
              ],
          rows: summary,
        },
        {
          title: fa ? "جزئیات" : "Visits",
          columns: fa
            ? ["نام", "نقش", "ورود UTC", "خروج UTC", "ثانیه", "شناسه", "جلسه"]
            : ["Name", "Role", "Join UTC", "Exit UTC", "Seconds", "ID", "Session"],
          rows: intervals,
        },
      ],
    };
    if (format === "xlsx") return exportQuizReport(report, "xlsx", "attendance");
    return { data: { ...report, sessions, sessionId: s.id } };
  }
}
