import {
  PERMISSIONS as P,
  SYSTEM_ROLE_PERMISSIONS as defaults,
  SYSTEM_ROLE_SLUGS as R,
} from "@repo/shared";
import { boundedGrants, optionalPublicGrants } from "./role-boundaries";
import { editableGrants, roleGrants } from "../../user/role-policy";
import type { CurrentUserType } from "../types/current-user.type";

const all = Object.values(P);
const admin = { roleSlugs: [R.ADMIN], permissions: defaults[R.ADMIN] } as CurrentUserType;
describe.each(Object.values(R))("%s permission boundary", (role) => {
  it("preserves the default and does not restore revoked grants", () => {
    expect(new Set(boundedGrants([role], defaults[role]))).toEqual(new Set(defaults[role]));
    expect(boundedGrants([role], [])).toEqual([]);
  });
  it("checks each catalog permission independently against the role ceiling", () => {
    const allowed = new Set([...defaults[role], ...optionalPublicGrants]);
    for (const key of all) {
      expect(boundedGrants([role], all).includes(key)).toBe(allowed.has(key));
      if (role !== R.ADMIN && !editableGrants(role).includes(key))
        expect(() => roleGrants(admin, role, [key], false)).toThrow();
    }
  });
  it("keeps administrative capabilities on the administrator only", () => {
    for (const key of [
      P.USER_MANAGE,
      P.TENANT_MANAGE,
      P.ENV_MANAGE,
      P.SETTINGS_MANAGE,
      P.COURSE_UPDATE,
      P.COURSE_DELETE,
    ])
      expect(boundedGrants([role], all).includes(key)).toBe(role === R.ADMIN);
  });
});
it("denies stale directory grants, unknown roles and unscoped reports", () => {
  expect(boundedGrants([R.TRAINER], [P.USER_DIRECTORY_READ])).toEqual([]);
  expect(boundedGrants(["constructor"], [P.USER_MANAGE])).toEqual([]);
  expect(boundedGrants([R.CONTENT_CREATOR], [P.REPORT_READ])).toEqual([]);
  expect(boundedGrants([R.STUDENT, R.TRAINER], [P.COURSE_UPDATE_OWN, P.USER_MANAGE])).toEqual([]);
});
