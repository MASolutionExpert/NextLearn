import { aiAdmin, restrictedAi, withoutAi } from "src/common/permissions/ai-access";
import { Injectable, Inject } from "@nestjs/common";
import { SYSTEM_ROLE_SLUGS, PERMISSIONS } from "@repo/shared";
import { and, eq, notExists } from "drizzle-orm";

import { DatabasePg } from "src/common";
import {
  permissionRoleRuleSets,
  permissionRoles,
  permissionRuleSetPermissions,
  permissionUserRoles,
  users,
  tenants,
} from "src/storage/schema";

import type { PermissionKey } from "@repo/shared";
import type { UUIDType } from "src/common";

@Injectable()
export class PermissionsService {
  constructor(@Inject("DB") private readonly db: DatabasePg) {}

  public excludeUsersWithPermission(permission: PermissionKey) {
    return notExists(
      this.db
        .select({ userId: permissionUserRoles.userId })
        .from(permissionUserRoles)
        .innerJoin(
          permissionRoles,
          and(
            eq(permissionRoles.id, permissionUserRoles.roleId),
            eq(permissionRoles.tenantId, permissionUserRoles.tenantId),
          ),
        )
        .innerJoin(
          permissionRoleRuleSets,
          and(
            eq(permissionRoleRuleSets.roleId, permissionRoles.id),
            eq(permissionRoleRuleSets.tenantId, permissionRoles.tenantId),
          ),
        )
        .innerJoin(
          permissionRuleSetPermissions,
          and(
            eq(permissionRuleSetPermissions.ruleSetId, permissionRoleRuleSets.ruleSetId),
            eq(permissionRuleSetPermissions.tenantId, permissionRoleRuleSets.tenantId),
          ),
        )
        .where(
          and(
            eq(permissionUserRoles.userId, users.id),
            eq(permissionRuleSetPermissions.permission, permission),
          ),
        ),
    );
  }

  public async getUserAccess(userId: UUIDType, dbInstance: DatabasePg = this.db) {
    const roleRows = await dbInstance
      .select({
        roleSlug: permissionRoles.slug,
        managing: tenants.isManaging,
      })
      .from(permissionUserRoles)
      .innerJoin(tenants, eq(tenants.id, permissionUserRoles.tenantId))
      .innerJoin(
        permissionRoles,
        and(
          eq(permissionRoles.id, permissionUserRoles.roleId),
          eq(permissionRoles.tenantId, permissionUserRoles.tenantId),
        ),
      )
      .where(eq(permissionUserRoles.userId, userId));

    const permissionRows = await dbInstance
      .select({
        permission: permissionRuleSetPermissions.permission,
      })
      .from(permissionUserRoles)
      .innerJoin(
        permissionRoles,
        and(
          eq(permissionRoles.id, permissionUserRoles.roleId),
          eq(permissionRoles.tenantId, permissionUserRoles.tenantId),
        ),
      )
      .innerJoin(
        permissionRoleRuleSets,
        and(
          eq(permissionRoleRuleSets.roleId, permissionRoles.id),
          eq(permissionRoleRuleSets.tenantId, permissionRoles.tenantId),
        ),
      )
      .innerJoin(
        permissionRuleSetPermissions,
        and(
          eq(permissionRuleSetPermissions.ruleSetId, permissionRoleRuleSets.ruleSetId),
          eq(permissionRuleSetPermissions.tenantId, permissionRoleRuleSets.tenantId),
        ),
      )
      .where(eq(permissionUserRoles.userId, userId));

    const roleSlugs = Array.from(new Set(roleRows.map((row) => row.roleSlug)));

    const directoryAllowed =
      roleSlugs.includes(SYSTEM_ROLE_SLUGS.ADMIN) ||
      roleSlugs.includes(SYSTEM_ROLE_SLUGS.CONTENT_CREATOR);
    const permissions = Array.from(
      new Set(
        permissionRows
          .filter((row) => directoryAllowed || row.permission !== PERMISSIONS.USER_DIRECTORY_READ)
          .map((row) => row.permission as PermissionKey)
          .filter((permission) => Object.values(PERMISSIONS).includes(permission)),
      ),
    );

    return {
      roleSlugs,
      permissions:
        !restrictedAi() ||
        (roleRows.some((row) => row.managing) && aiAdmin({ permissions, roleSlugs }))
          ? permissions
          : withoutAi(permissions),
    };
  }
}
