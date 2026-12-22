import { ForbiddenException } from "@nestjs/common";
import {
  PERMISSIONS as P,
  SYSTEM_ROLE_PERMISSIONS as defaults,
  SYSTEM_ROLE_SLUGS as R,
  type SystemRoleSlug,
} from "@repo/shared";

import {
  mayImportRow,
  canEditDirectory,
  directoryScope,
  authorizeCreation,
  roleGrants,
  editableGrants,
} from "./role-policy";
import type { CurrentUserType } from "src/common/types/current-user.type";

const actor = (role: SystemRoleSlug) =>
  ({ roleSlugs: [role], permissions: defaults[role] }) as CurrentUserType;
const admin = actor(R.ADMIN);
const operator = actor(R.CONTENT_CREATOR);
const student = {
  phone: "09121234567",
  nationalId: "0499370899",
  firstName: "Test",
  lastName: "User",
  email: "test@example.invalid",
  roleSlugs: [R.STUDENT],
};
describe("Tenant role boundaries", () => {
  it("requires a single scoped role and whitelists account fields", () => {
    const user = authorizeCreation(operator, {
      ...student,
      ...{ archived: true, tenantId: "other" },
    });
    expect(user).toEqual(student);
    for (const roleSlugs of [[], [R.ADMIN], [R.STUDENT, R.TRAINER], [R.STUDENT, R.STUDENT]]) {
      expect(() => authorizeCreation(operator, { ...student, roleSlugs })).toThrow(
        ForbiddenException,
      );
    }
    expect(() =>
      authorizeCreation(operator, {
        ...student,
        managedGroupIds: ["00000000-0000-4000-8000-000000000001"],
      }),
    ).toThrow(ForbiddenException);
    expect(() => authorizeCreation(actor(R.TRAINER), student)).toThrow(ForbiddenException);
    expect(() => authorizeCreation({ ...operator, permissions: [] }, student)).toThrow(
      ForbiddenException,
    );
    expect(authorizeCreation(admin, { ...student, roleSlugs: [R.TRAINER] }).roleSlugs).toEqual([
      R.TRAINER,
    ]);
  });
  it("protects the administrator, support sessions and nondelegable capabilities", () => {
    for (const role of [R.ADMIN, "unknown", "constructor"])
      expect(() => roleGrants(admin, role, [], false)).toThrow(ForbiddenException);
    for (const user of [operator, { ...admin, isSupportMode: true }])
      expect(() => roleGrants(user, R.STUDENT, [], false)).toThrow(ForbiddenException);
    for (const p of [
      P.USER_MANAGE,
      P.TENANT_MANAGE,
      P.LIVE_TRAINING_DELETE_OWN,
      P.COURSE_UPDATE,
      P.USER_CREATE_STUDENT,
    ])
      expect(() => roleGrants(admin, R.TRAINER, [p], false)).toThrow(ForbiddenException);
  });
  it("preserves the host controls and leaves course and user access read-only", () => {
    const grants = defaults[R.TRAINER];
    expect(grants).toEqual(
      expect.arrayContaining([
        P.USER_DIRECTORY_READ,
        P.COURSE_READ_ASSIGNED,
        P.LIVE_TRAINING_START,
        P.LIVE_TRAINING_END,
      ]),
    );
    for (const p of [
      P.LIVE_TRAINING_UPDATE_OWN,
      P.LIVE_TRAINING_DELETE_OWN,
      P.COURSE_CREATE,
      P.USER_MANAGE,
    ])
      expect(grants).not.toContain(p);
  });
  it("limits delegated imports to individually granted roles and groups", () => {
    expect(defaults[R.TRAINER]).not.toContain(P.LIVE_TRAINING_CREATE);
    expect(defaults[R.CONTENT_CREATOR]).toEqual(
      expect.arrayContaining([
        P.COURSE_ENROLLMENT,
        P.GROUP_MANAGE,
        P.CATEGORY_MANAGE,
        P.COURSE_CREATE,
        P.USER_IMPORT,
      ]),
    );
    for (const r of [R.STUDENT, R.TRAINER])
      expect(mayImportRow(operator, [r], ["group"])).toBe(true);
    for (const roles of [[R.ADMIN], [R.CONTENT_CREATOR], [R.TRAINER, R.STUDENT], []])
      expect(mayImportRow(operator, roles, [])).toBe(false);
    for (const grant of [P.USER_IMPORT, P.USER_CREATE_STUDENT, P.GROUP_MANAGE])
      expect(
        mayImportRow(
          { ...operator, permissions: operator.permissions.filter((k) => k !== grant) },
          [R.STUDENT],
          ["group"],
        ),
      ).toBe(false);
  });
  it("supports revocation, protected self access, and reset", () => {
    const allowed = editableGrants(R.CONTENT_CREATOR).filter(
      (p) => p !== P.USER_CREATE_STUDENT && defaults[R.CONTENT_CREATOR].includes(p),
    );
    const { grants } = roleGrants(admin, R.CONTENT_CREATOR, allowed, false);
    expect(grants).not.toContain(P.USER_CREATE_STUDENT);
    expect(grants).toContain(P.ACCOUNT_READ_SELF);
    expect(roleGrants(admin, R.CONTENT_CREATOR, [], true).grants).toEqual(
      defaults[R.CONTENT_CREATOR],
    );
  });
});

describe("Scoped accounts", () => {
  it.each([
    [R.CONTENT_CREATOR, R.TRAINER],
    [R.TRAINER, R.CONTENT_CREATOR],
  ])("combines %s and %s", (a, b) => {
    const dual = {
      ...operator,
      roleSlugs: [a, b],
      permissions: [...new Set([...defaults[a], ...defaults[b]])],
    };
    expect(directoryScope(dual)).toEqual([R.STUDENT, R.TRAINER]);
    expect(canEditDirectory(dual, [R.TRAINER])).toBe(true);
    expect(authorizeCreation(dual, student)).toEqual(student);
    expect(mayImportRow(dual, [R.TRAINER], ["group"])).toBe(true);
    expect(mayImportRow(dual, [R.ADMIN], [])).toBe(false);
  });
  it("grants creation independently from editing", () => {
    const teacher = { ...student, roleSlugs: [R.TRAINER] };
    expect(authorizeCreation(operator, teacher)).toEqual(teacher);
    expect(() =>
      authorizeCreation({ ...operator, permissions: [P.USER_CREATE_STUDENT] }, teacher),
    ).toThrow();
    expect(() =>
      authorizeCreation(
        { ...operator, permissions: [P.USER_MANAGE] },
        { ...student, roleSlugs: [R.ADMIN] },
      ),
    ).toThrow();
    expect(editableGrants(R.CONTENT_CREATOR)).toEqual(
      expect.arrayContaining([
        P.USER_CREATE_TRAINER,
        P.USER_CREATE_STUDENT,
        P.USER_UPDATE_TRAINER,
        P.USER_UPDATE_STUDENT,
        P.USER_DIRECTORY_READ,
      ]),
    );
  });
  it("fails closed for mixed roles, support sessions and revoked grants", () => {
    expect(canEditDirectory(operator, [R.STUDENT])).toBe(true);
    expect(canEditDirectory(operator, [R.TRAINER])).toBe(true);
    for (const roles of [
      [R.ADMIN],
      [R.ADMIN, R.STUDENT],
      [R.TRAINER, R.CONTENT_CREATOR],
      [],
      [R.REVIEWER],
    ])
      expect(canEditDirectory(operator, roles)).toBe(false);
    expect(canEditDirectory({ ...operator, isSupportMode: true }, [R.STUDENT])).toBe(false);
    expect(
      canEditDirectory(
        { ...operator, permissions: [P.USER_DIRECTORY_READ, P.USER_UPDATE_STUDENT] },
        [R.TRAINER],
      ),
    ).toBe(false);
    expect(
      canEditDirectory({ ...operator, permissions: [P.USER_UPDATE_STUDENT] }, [R.STUDENT]),
    ).toBe(false);
  });
  it("restricts the trainer to student names", () => {
    expect(directoryScope(actor(R.TRAINER))).toEqual([R.STUDENT]);
    expect(directoryScope(operator)).toEqual([R.STUDENT, R.TRAINER]);
    expect(canEditDirectory(actor(R.TRAINER), [R.STUDENT])).toBe(false);
    expect(() => directoryScope(actor(R.STUDENT))).toThrow();
  });
});
