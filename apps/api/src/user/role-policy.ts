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

export function managesAllUsers(actor: CurrentUserType) {
  return (
    actor.roleSlugs.includes(SYSTEM_ROLE_SLUGS.ADMIN) &&
    actor.permissions.includes(PERMISSIONS.USER_MANAGE)
  );
}
export function canCreateRole(actor: CurrentUserType, roles: string[]) {
  if (actor.isSupportMode) return false;
  if (
    actor.roleSlugs.includes(SYSTEM_ROLE_SLUGS.ADMIN) &&
    actor.permissions.includes(PERMISSIONS.USER_MANAGE)
  )
    return true;
  if (!actor.roleSlugs.includes(SYSTEM_ROLE_SLUGS.CONTENT_CREATOR) || roles.length !== 1)
    return false;
  const [target] = roles;
  return (
    (target === SYSTEM_ROLE_SLUGS.STUDENT &&
      actor.permissions.includes(PERMISSIONS.USER_CREATE_STUDENT)) ||
    (target === SYSTEM_ROLE_SLUGS.TRAINER &&
      actor.permissions.includes(PERMISSIONS.USER_CREATE_TRAINER))
  );
}

export function mayImportRow(actor: CurrentUserType, roles: string[], groups: string[]) {
  if (!canCreateRole(actor, roles)) return false;
  if (
    actor.roleSlugs.includes(SYSTEM_ROLE_SLUGS.ADMIN) &&
    actor.permissions.includes(PERMISSIONS.USER_MANAGE)
  )
    return true;
  return (
    actor.permissions.includes(PERMISSIONS.USER_IMPORT) &&
    (!groups.length || actor.permissions.includes(PERMISSIONS.GROUP_MANAGE))
  );
}

export function authorizeCreation(actor: CurrentUserType, input: CreateUserBody): CreateUserBody {
  if (!canCreateRole(actor, input.roleSlugs))
    throw new ForbiddenException("auth.error.missingPermission");
  if (
    actor.roleSlugs.includes(SYSTEM_ROLE_SLUGS.ADMIN) &&
    actor.permissions.includes(PERMISSIONS.USER_MANAGE)
  )
    return input;
  if (input.managedGroupIds?.length) throw new ForbiddenException("auth.error.missingPermission");
  const [target] = input.roleSlugs;
  const { nationalId, phone, password, email, firstName, lastName, language } = input;
  return { nationalId, phone, password, email, firstName, lastName, language, roleSlugs: [target] };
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

export function directoryScope(actor: CurrentUserType) {
  const operator = actor.roleSlugs.includes(SYSTEM_ROLE_SLUGS.CONTENT_CREATOR);
  if (
    !actor.permissions.includes(PERMISSIONS.USER_DIRECTORY_READ) ||
    actor.isSupportMode ||
    (!operator &&
      !actor.roleSlugs.includes(SYSTEM_ROLE_SLUGS.TRAINER) &&
      !actor.roleSlugs.includes(SYSTEM_ROLE_SLUGS.ADMIN))
  )
    throw new ForbiddenException();
  return operator || actor.roleSlugs.includes(SYSTEM_ROLE_SLUGS.ADMIN)
    ? [SYSTEM_ROLE_SLUGS.STUDENT, SYSTEM_ROLE_SLUGS.TRAINER]
    : [SYSTEM_ROLE_SLUGS.STUDENT];
}
export function canEditDirectory(actor: CurrentUserType, roles: string[]) {
  if (
    actor.isSupportMode ||
    !actor.roleSlugs.includes(SYSTEM_ROLE_SLUGS.CONTENT_CREATOR) ||
    roles.length !== 1 ||
    !actor.permissions.includes(PERMISSIONS.USER_DIRECTORY_READ)
  )
    return false;
  if (roles[0] === SYSTEM_ROLE_SLUGS.STUDENT)
    return actor.permissions.includes(PERMISSIONS.USER_UPDATE_STUDENT);
  return (
    roles[0] === SYSTEM_ROLE_SLUGS.TRAINER &&
    actor.permissions.includes(PERMISSIONS.USER_UPDATE_TRAINER)
  );
}
