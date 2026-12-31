import { PERMISSIONS, SYSTEM_ROLE_SLUGS } from "@repo/shared";
import { sql } from "drizzle-orm";
import type { CurrentUserType } from "src/common/types/current-user.type";
import { Injectable, NotFoundException } from "@nestjs/common";
import { defer, from, lastValueFrom } from "rxjs";

import { TenantDbRunnerService } from "./tenant-db-runner.service";
import { TenantResolverService } from "./tenant-resolver.service";

import type { CallHandler, ExecutionContext, NestInterceptor } from "@nestjs/common";

@Injectable()
export class TenantRlsInterceptor implements NestInterceptor {
  private static readonly BYPASSED_PATHS = new Set<string>([
    "/api/healthcheck",
    "/api/integration/tenants",
    "/api/certificates/share",
    "/api/certificates/share-image",
    "/api/live-training/livekit/webhook",
    "/api/live-training/plugnmeet/webhook",
    "/api/calendar/microsoft/notifications",
    "/api/calendar/microsoft/lifecycle-notifications",
    "/api/calendar/google/notifications",
    "/api/oauth/register",
    "/api/oauth/authorize",
    "/api/oauth/token",
    "/api/oauth/revoke",
    "/api/mcp",
    "/api/mcp/external-conversations",
  ]);

  constructor(
    private readonly runner: TenantDbRunnerService,
    private readonly tenantResolver: TenantResolverService,
  ) {}

  intercept(ctx: ExecutionContext, next: CallHandler) {
    if (ctx.getType() !== "http") {
      return next.handle();
    }

    const req = ctx.switchToHttp().getRequest();

    const { path } = req;

    if (path && this.shouldBypassTenantResolution(path)) {
      return next.handle();
    }

    return defer(() =>
      from(
        this.tenantResolver.resolveTenantId(req).then((tenantId) => {
          if (!tenantId) throw new NotFoundException("tenant.error.notFound");

          return this.runner.runWithTenantContext(tenantId, async () => {
            const actor = req.user as CurrentUserType | undefined;
            if (
              actor?.tenantId === tenantId &&
              actor.roleSlugs?.includes(SYSTEM_ROLE_SLUGS.CONTENT_CREATOR) &&
              actor.permissions?.includes(PERMISSIONS.COURSE_UPDATE_OWN)
            ) {
              const rows = await this.runner.transactionWithHandle((transaction) =>
                transaction.execute<{ course_id: string }>(
                  sql`select distinct co.course_id from course_operators co join permission_user_roles ur on ur.user_id=co.user_id and ur.tenant_id=co.tenant_id join permission_roles r on r.id=ur.role_id and r.tenant_id=co.tenant_id where co.user_id=${actor.userId} and co.tenant_id=${tenantId} and r.slug='content_creator'`,
                ),
              );
              req.user = { ...actor, managedCourseIds: rows.map((row) => row.course_id) };
            }
            if (
              actor?.tenantId === tenantId &&
              actor.roleSlugs?.includes(SYSTEM_ROLE_SLUGS.TRAINER) &&
              actor.permissions?.includes(PERMISSIONS.COURSE_READ_ASSIGNED)
            ) {
              const rows = await this.runner.transactionWithHandle((transaction) =>
                transaction.execute<{ course_id: string }>(
                  sql`select distinct f.course_id from course_faculty f join courses c on c.id=f.course_id and c.tenant_id=f.tenant_id join permission_user_roles ur on ur.user_id=f.user_id and ur.tenant_id=f.tenant_id join permission_roles r on r.id=ur.role_id and r.tenant_id=f.tenant_id where f.user_id=${actor.userId} and f.tenant_id=${tenantId} and r.slug='trainer' and not c.is_archived`,
                ),
              );
              req.user = { ...req.user, teachingCourseIds: rows.map((row) => row.course_id) };
            }
            return lastValueFrom(next.handle());
          });
        }),
      ),
    );
  }

  private shouldBypassTenantResolution(path: string): boolean {
    if (TenantRlsInterceptor.BYPASSED_PATHS.has(path)) return true;

    const normalizedPath = path.endsWith("/") ? path.slice(0, -1) : path;
    return TenantRlsInterceptor.BYPASSED_PATHS.has(normalizedPath);
  }
}
