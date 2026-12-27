import { PERMISSIONS, SYSTEM_ROLE_SLUGS, type PermissionKey } from "@repo/shared";
import type { CurrentUserType } from "src/common/types/current-user.type";

export const restrictedAi = () => process.env.NEXTLEARN_AI_ACCESS !== "roles";
const keys = new Set<PermissionKey>([
  PERMISSIONS.AI_USE,
  PERMISSIONS.AI_THREAD_READ,
  PERMISSIONS.COURSE_AI_GENERATION,
]);
export const withoutAi = (permissions: PermissionKey[]) => permissions.filter((p) => !keys.has(p));
export const aiAdmin = (
  user: Pick<CurrentUserType, "roleSlugs" | "permissions" | "isSupportMode">,
) =>
  !user.isSupportMode &&
  user.roleSlugs?.includes(SYSTEM_ROLE_SLUGS.ADMIN) &&
  user.permissions?.includes(PERMISSIONS.TENANT_MANAGE);
export const hideAi = (user?: CurrentUserType | null) =>
  restrictedAi() && !(user && aiAdmin(user) && user.permissions.includes(PERMISSIONS.AI_USE));
export function applyAiPolicy<T extends CurrentUserType>(user: T): T {
  return restrictedAi() && !aiAdmin(user)
    ? { ...user, permissions: withoutAi(user.permissions ?? []) }
    : user;
}
