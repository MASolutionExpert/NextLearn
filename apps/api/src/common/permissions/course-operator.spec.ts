import { PERMISSIONS } from "@repo/shared";
import { canUpdateCourseByAuthor } from "./course-permission.utils";
import type { CurrentUserType } from "../types/current-user.type";

describe("course operator access", () => {
  const actor = {
    userId: "delegate",
    permissions: [PERMISSIONS.COURSE_UPDATE_OWN],
    managedCourseIds: ["assigned"],
  } as CurrentUserType;
  it("scopes delegation to a single course even with the same author", () => {
    expect(canUpdateCourseByAuthor(actor, "owner", "assigned")).toBe(true);
    expect(canUpdateCourseByAuthor(actor, "owner", "other")).toBe(false);
    expect(canUpdateCourseByAuthor(actor, "owner")).toBe(false);
  });
  it("requires the role permission and an active grant", () => {
    expect(canUpdateCourseByAuthor({ ...actor, permissions: [] }, "owner", "assigned")).toBe(false);
    expect(canUpdateCourseByAuthor({ ...actor, managedCourseIds: [] }, "owner", "assigned")).toBe(
      false,
    );
    expect(canUpdateCourseByAuthor(actor, "delegate", "other")).toBe(true);
  });
});
