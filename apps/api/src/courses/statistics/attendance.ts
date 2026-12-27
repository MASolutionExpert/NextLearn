import { sql } from "drizzle-orm";
import { getRestrictedIdsSqlFragment } from "src/common/utils/restrictedIds";
import type { DatabasePg } from "src/common";
import type { CourseStatisticsLearnerScope } from "./course-statistics.types";
import type { ReportSection } from "./quiz-report";
export type AttendanceOptions = {
  courseId: string;
  language: string;
  sessionId?: string;
  groupId?: string;
};
export async function readAttendance(
  db: DatabasePg,
  tenant: string,
  scope: CourseStatisticsLearnerScope,
  { courseId, language, sessionId }: AttendanceOptions,
) {
  const fa = language === "fa";
  const sessions = await db.execute<{
    id: string;
    title: string;
    start: string;
    end: string | null;
    training: string;
  }>(sql`
select s.id,t.id training,concat_ws(' / ',coalesce(c.title->>${language}::text,c.title->>c.base_language),coalesce(e.title->>${language}::text,e.title->>e.base_language)) title,
s.started_at as start,s.ended_at as "end"
from live_training_links l join courses c on c.id=l.entity_id and c.tenant_id=l.tenant_id
join live_trainings t on t.id=l.live_training_id and t.tenant_id=l.tenant_id
join calendar_events e on e.id=t.calendar_event_id and e.tenant_id=t.tenant_id
join live_training_sessions s on s.live_training_id=t.id and s.tenant_id=t.tenant_id
where l.entity_type='course' and l.entity_id=${courseId} and l.tenant_id=${tenant} and t.delivery_type='online' and s.started_at is not null and s.status <> 'failed'
order by s.started_at desc,s.id`);
  const session = sessionId ? sessions.find((s) => s.id === sessionId) : sessions[0];
  const sections: ReportSection[] = [];
  const date = (v: string | null) => (v ? new Date(v).toISOString() : "—");
  const title = session ? [session.title, date(session.start), date(session.end)].join(" · ") : "";
  if (session) {
    const rows = await db.execute<{
      id: string;
      name: string;
      entry: string | null;
      exit: string | null;
    }>(sql`
select u.id,concat_ws(' ',u.first_name,u.last_name) as name,a.joined_at entry,case when a.joined_at is not null then coalesce(a.left_at,${session.end}::timestamptz) end as exit
from student_courses sc join users u on u.id=sc.student_id
left join live_training_attendance a on a.user_id=u.id and a.live_training_session_id=${session.id} and a.tenant_id=sc.tenant_id
where sc.course_id=${courseId} and sc.tenant_id=${tenant} and sc.status='enrolled' and u.deleted_at is null
and (sc.enrolled_at is null or sc.enrolled_at<=coalesce(${session.end}::timestamptz,now()) or a.joined_at is not null)
${getRestrictedIdsSqlFragment(scope.restricted, scope.userIds, sql`u.id`)}
order by u.last_name,u.first_name,u.id,a.joined_at`);
    const people = new Map<string, (typeof rows)[number][]>();
    for (const row of rows) {
      if (!people.has(row.id)) people.set(row.id, []);
      people.get(row.id)!.push(row);
    }
    const summary: ReportSection = {
      title: fa ? "حضور و غیاب" : "Attendance",
      columns: fa
        ? [
            "نام",
            "وضعیت",
            "دفعات ورود",
            "اولین ورود UTC",
            "آخرین خروج UTC",
            "مدت (ثانیه)",
            "شناسه کاربر",
            "شناسه جلسه",
          ]
        : [
            "Name",
            "Status",
            "Visits",
            "First join UTC",
            "Last exit UTC",
            "Seconds",
            "User ID",
            "Session ID",
          ],
      rows: [],
    };
    const visits: ReportSection = {
      title: fa ? "تردد" : "Visits",
      columns: fa
        ? ["نام", "ورود UTC", "خروج UTC", "مدت (ثانیه)", "شناسه کاربر"]
        : ["Name", "Join UTC", "Exit UTC", "Seconds", "User ID"],
      rows: [],
    };
    for (const [id, list] of people) {
      const first = list[0];
      let total = 0,
        last = 0,
        open = false;
      for (const r of list) {
        if (!r.entry) continue;
        const start = Date.parse(r.entry),
          end = r.exit ? Date.parse(r.exit) : Date.now();
        if (!r.exit) open = true;
        total += Math.max(0, end - Math.max(last, start));
        last = Math.max(end, last);
        visits.rows.push([
          r.name,
          date(r.entry),
          date(r.exit),
          Math.max(0, Math.floor((end - start) / 1000)),
          id,
        ]);
      }
      summary.rows.push([
        first.name,
        first.entry
          ? fa
            ? "حاضر"
            : "Present"
          : session.end
            ? fa
              ? "غایب"
              : "Absent"
            : fa
              ? "هنوز وارد نشده"
              : "Pending",
        first.entry ? list.length : 0,
        date(first.entry),
        last && !open ? date(new Date(last).toISOString()) : "—",
        Math.floor(total / 1000),
        id,
        session.id,
      ]);
    }
    sections.push(summary, visits);
  }
  return { title, fa, sections, sessions: Array.from(sessions), sessionId: session?.id };
}
