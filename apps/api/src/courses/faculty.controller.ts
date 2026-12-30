import {
  Controller,
  Get,
  Put,
  Inject,
  Param,
  Query,
  Body,
  ParseUUIDPipe,
  NotFoundException,
  UseGuards,
  BadRequestException,
} from "@nestjs/common";
import { PERMISSIONS } from "@repo/shared";
import { sql } from "drizzle-orm";
import { DatabasePg } from "src/common";
import { DB } from "src/storage/db/db.providers";
import { RequirePermission } from "src/common/decorators/require-permission.decorator";
import { CurrentUser } from "src/common/decorators/user.decorator";
import { PermissionsGuard } from "src/common/guards/permissions.guard";
import { CurrentUserType } from "src/common/types/current-user.type";

const eligibleFor = (
  operators: boolean,
  courseId: string,
) => sql`select distinct u.id,concat_ws(' ',u.first_name,u.last_name) as name from users u
join permission_user_roles ur on ur.user_id=u.id and ur.tenant_id=u.tenant_id
join permission_roles r on r.id=ur.role_id and r.tenant_id=u.tenant_id
where r.slug=${operators ? "content_creator" : "trainer"} and u.id<>(select author_id from courses where id=${courseId}) and not exists(select 1 from permission_user_roles ua join permission_roles ra on ra.id=ua.role_id and ra.tenant_id=ua.tenant_id where ua.user_id=u.id and ua.tenant_id=u.tenant_id and ra.slug='admin') and not u.archived and u.deleted_at is null and u.tenant_id=current_setting('app.tenant_id')::uuid`;
@Controller("course")
@UseGuards(PermissionsGuard)
export class FacultyController {
  constructor(@Inject(DB) private readonly db: DatabasePg) {}
  private async check(id: string, user: CurrentUserType, kind: string) {
    if (kind !== "operators" && kind !== "faculty") throw new BadRequestException();
    const operators = kind === "operators";
    if (!operators && user.managedCourseIds?.includes(id)) return;
    const [row] = await this.db.execute(
      sql`select id from courses where id=${id} and tenant_id=${user.tenantId} and (author_id=${user.userId} or ${user.permissions.includes(PERMISSIONS.COURSE_UPDATE)})`,
    );
    if (!row) throw new NotFoundException();
  }
  @Get(":id/faculty")
  @RequirePermission(PERMISSIONS.COURSE_UPDATE, PERMISSIONS.COURSE_UPDATE_OWN)
  async list(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: CurrentUserType,
    @Query("q") q = "",
    @Query("kind") kind = "faculty",
  ) {
    await this.check(id, user, kind);
    const table = sql.identifier(kind === "operators" ? "course_operators" : "course_faculty");
    const eligible = eligibleFor(kind === "operators", id);
    if (typeof q !== "string" || q.length > 100) throw new BadRequestException();
    return {
      data: await this.db.execute(
        sql`with trainers as (${eligible}), choices as (select t.*,f.user_id is not null assigned from trainers t left join ${table} f on f.course_id=${id} and f.user_id=t.id) select * from choices where assigned union all (select * from choices where not assigned and strpos(lower(name),lower(${q.trim()}))>0 order by name,id limit 40) order by assigned desc,name,id`,
      ),
    };
  }
  @Put(":id/faculty/:uid")
  @RequirePermission(PERMISSIONS.COURSE_UPDATE, PERMISSIONS.COURSE_UPDATE_OWN)
  async assign(
    @Param("id", ParseUUIDPipe) id: string,
    @Param("uid", ParseUUIDPipe) uid: string,
    @Body("assigned") assigned: boolean,
    @Query("kind") kind = "faculty",
    @CurrentUser() user: CurrentUserType,
  ) {
    await this.check(id, user, kind);
    const table = sql.identifier(kind === "operators" ? "course_operators" : "course_faculty");
    const eligible = eligibleFor(kind === "operators", id);
    const owner = await this.db.execute(
      sql`select id from courses where id=${id} and tenant_id=${user.tenantId} and author_id=${uid}`,
    );
    if (owner.length) throw new BadRequestException();
    if (typeof assigned !== "boolean") throw new BadRequestException();
    if (assigned) {
      const rows = await this.db.execute(
        sql`insert into ${table}(course_id,user_id) select ${id},t.id from (${eligible}) t where t.id=${uid} on conflict(course_id,user_id) do update set user_id=excluded.user_id returning user_id`,
      );
      if (!rows.length) throw new NotFoundException();
    } else
      await this.db.execute(sql`delete from ${table} where course_id=${id} and user_id=${uid}`);
    return { data: true };
  }
}
