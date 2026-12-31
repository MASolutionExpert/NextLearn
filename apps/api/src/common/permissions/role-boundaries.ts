import {
  PERMISSIONS as P,
  SYSTEM_ROLE_PERMISSIONS as defaults,
  SYSTEM_ROLE_SLUGS as R,
  type PermissionKey,
} from "@repo/shared";

export const optionalPublicGrants = [
  P.NEWS_READ_PUBLIC,
  P.ARTICLE_READ_PUBLIC,
  P.QA_READ_PUBLIC,
  P.CALENDAR_READ,
  P.FORUM_READ,
  P.ANNOUNCEMENT_READ,
];
const maximum = new Map<string, Set<PermissionKey>>(
  Object.values(R).map((role) => [
    role,
    new Set<PermissionKey>([...defaults[role], ...optionalPublicGrants]),
  ]),
);
const known = new Set<PermissionKey>(Object.values(P));
const customBaseline = new Set<PermissionKey>([
  P.COURSE_READ,
  P.COURSE_READ_ASSIGNED,
  P.USER_READ_SELF,
  P.ACCOUNT_READ_SELF,
  P.SETTINGS_READ_SELF,
  P.DASHBOARD_READ,
  P.ENV_READ_PUBLIC,
  ...optionalPublicGrants,
]);

// Apply the same ceiling to stored rules and pre-existing sessions. Never add a grant.
export function boundedGrants(roles: readonly string[], grants: readonly PermissionKey[]) {
  const allowed = roles.map((role) => maximum.get(role) ?? customBaseline);
  const result = [...new Set(grants)].filter(
    (key) => known.has(key) && allowed.some((set) => set.has(key)),
  );
  return result.filter(
    (key) =>
      key !== P.REPORT_READ ||
      result.includes(P.COURSE_UPDATE) ||
      result.includes(P.COURSE_UPDATE_OWN),
  );
}
