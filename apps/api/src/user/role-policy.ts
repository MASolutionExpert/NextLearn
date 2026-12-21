import { ForbiddenException } from "@nestjs/common";
import {
  PERMISSIONS,
  SYSTEM_ROLE_PERMISSIONS,
  SYSTEM_ROLE_SLUGS,
  type PermissionKey,
  type SystemRoleSlug,
} from "@repo/shared";

import type { CurrentUserType } from "src/common/types/current-user.type";
import type { CreateUserBody } from "./schemas/createUser.schema";

export function authorizeCreation(actor: CurrentUserType, input: CreateUserBody): CreateUserBody {
  if (actor.permissions.includes(PERMISSIONS.USER_MANAGE)) return input;
  if (
    !actor.permissions.includes(PERMISSIONS.USER_CREATE_STUDENT) ||
    !actor.roleSlugs.includes(SYSTEM_ROLE_SLUGS.CONTENT_CREATOR) ||
    input.roleSlugs.length !== 1 ||
    input.roleSlugs[0] !== SYSTEM_ROLE_SLUGS.STUDENT ||
    input.managedGroupIds?.length
  )
    throw new ForbiddenException("auth.error.missingPermission");
  const { email, firstName, lastName, language } = input;
  return { email, firstName, lastName, language, roleSlugs: [SYSTEM_ROLE_SLUGS.STUDENT] };
}

const protectedGrants = new Set<PermissionKey>([
  PERMISSIONS.USER_READ_SELF,
  PERMISSIONS.ACCOUNT_READ_SELF,
  PERMISSIONS.ACCOUNT_UPDATE_SELF,
  PERMISSIONS.SETTINGS_READ_SELF,
  PERMISSIONS.SETTINGS_UPDATE_SELF,
  PERMISSIONS.DASHBOARD_READ,
  PERMISSIONS.ENV_READ_PUBLIC,
  PERMISSIONS.FILE_UPLOAD,
  PERMISSIONS.FILE_DELETE,
  PERMISSIONS.QA_MANAGE_OWN,
]);

// A delegated role may recover its own capabilities and basic public content access.
// Tenant administration, arbitrary role assignment and other roles' powers are never delegated.
export function editableGrants(slug: SystemRoleSlug): PermissionKey[] {
  if (slug === SYSTEM_ROLE_SLUGS.ADMIN) return [];
  return [
    ...new Set([
      ...SYSTEM_ROLE_PERMISSIONS[slug],
      PERMISSIONS.NEWS_READ_PUBLIC,
      PERMISSIONS.ARTICLE_READ_PUBLIC,
      PERMISSIONS.QA_READ_PUBLIC,
      PERMISSIONS.CALENDAR_READ,
      PERMISSIONS.FORUM_READ,
      PERMISSIONS.ANNOUNCEMENT_READ,
    ]),
  ].filter((key) => !protectedGrants.has(key));
}

export function roleGrants(
  actor: CurrentUserType,
  slug: string,
  selected: string[],
  reset: boolean,
) {
  const role = Object.values(SYSTEM_ROLE_SLUGS).find((s) => s === slug);
  if (
    !role ||
    role === SYSTEM_ROLE_SLUGS.ADMIN ||
    actor.isSupportMode ||
    !actor.roleSlugs.includes(SYSTEM_ROLE_SLUGS.ADMIN) ||
    !actor.permissions.includes(PERMISSIONS.USER_MANAGE)
  )
    throw new ForbiddenException("auth.error.missingPermission");
  const editable = editableGrants(role);
  if (selected.some((key) => !editable.some((item) => item === key)))
    throw new ForbiddenException("auth.error.missingPermission");
  const defaults = SYSTEM_ROLE_PERMISSIONS[role];
  const grants = reset
    ? defaults
    : [
        ...defaults.filter((key) => !editable.includes(key)),
        ...editable.filter((key) => selected.includes(key)),
      ];
  return { role, grants };
}
