import { sql, type SQL } from "drizzle-orm";
import { courses } from "src/storage/schema";
import type { ReportsAccess } from "../reports-access.types";

// Background exports must resolve current delegation just like interactive reports.
export function managedReportCourse(
  access: ReportsAccess,
  id: SQL = sql`${courses.id}`,
  author: SQL = sql`${courses.authorId}`,
) {
  return sql`(${author}=${access.userId} OR EXISTS (
 SELECT 1 FROM course_operators co
 JOIN permission_user_roles ur ON ur.tenant_id=co.tenant_id AND ur.user_id=co.user_id
 JOIN permission_roles pr ON pr.tenant_id=ur.tenant_id AND pr.id=ur.role_id
 WHERE co.course_id=${id} AND co.tenant_id=${access.tenantId} AND co.user_id=${access.userId} AND pr.slug='content_creator'
 ))`;
}
