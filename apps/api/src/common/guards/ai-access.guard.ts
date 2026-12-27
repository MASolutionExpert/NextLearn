import { PATH_METADATA } from "@nestjs/common/constants";
import { aiAdmin, restrictedAi } from "src/common/permissions/ai-access";
import {
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";
import { PERMISSIONS } from "@repo/shared";
import { eq } from "drizzle-orm";

import { DatabasePg } from "src/common";
import { hasPermission } from "src/common/permissions/permission.utils";
import { DB_ADMIN } from "src/storage/db/db.providers";
import { tenants } from "src/storage/schema";

import type { CurrentUserType } from "src/common/types/current-user.type";

@Injectable()
export class AiAccessGuard implements CanActivate {
  constructor(@Inject(DB_ADMIN) private readonly dbBase: DatabasePg) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (!restrictedAi()) return true;
    const ws = context.getType() === "ws";
    const req = ws ? context.switchToWs().getClient().data : context.switchToHttp().getRequest();
    if (!ws) {
      const route = [context.getClass(), context.getHandler()]
        .map((t) => Reflect.getMetadata(PATH_METADATA, t))
        .join("/")
        .split("/")
        .filter(Boolean)
        .join("/");
      if (
        !/^(ai|assistant|luma|live-creators|ingestion|admin\/ai-threads|settings\/voice-usage|course\/generate-translations|course\/[^/]+\/(translation-job|statistics\/students-ai-mentor-results)|lesson\/([^/]+\/ai-(judge|mentor)-configuration|beta-(create|update)-lesson\/ai|ai-mentor))(\/|$)/.test(
          route,
        ) &&
        !(route === "helpdesk/search" && req.body?.mode === "hybrid") &&
        !(route.startsWith("lesson") && req.body?.type === "ai_mentor")
      )
        return true;
    }
    const user = req.user as CurrentUserType | undefined;

    if (!user) throw new UnauthorizedException("auth.error.unauthenticated");

    if (!aiAdmin(user) || !hasPermission(user.permissions, PERMISSIONS.AI_USE)) {
      throw new ForbiddenException("auth.error.missingPermission");
    }

    const [tenant] = await this.dbBase
      .select({ isManaging: tenants.isManaging })
      .from(tenants)
      .where(eq(tenants.id, user.tenantId))
      .limit(1);

    if (!tenant?.isManaging) {
      throw new ForbiddenException("superAdminTenants.error.managingTenantRequired");
    }

    return true;
  }
}
