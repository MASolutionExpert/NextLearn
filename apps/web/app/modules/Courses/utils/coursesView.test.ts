import { PERMISSIONS } from "@repo/shared";
import { expect, it } from "vitest";
import { getRequestedCoursesView } from "./coursesView";
it.each([
  PERMISSIONS.COURSE_READ_ASSIGNED,
  PERMISSIONS.COURSE_UPDATE,
  PERMISSIONS.COURSE_UPDATE_OWN,
])("uses folders for %s and respects the explicit catalogue", (permission) => {
  expect(getRequestedCoursesView(new URLSearchParams(), [permission])).toBe("table");
  expect(getRequestedCoursesView(new URLSearchParams("view=catalogue"), [permission])).toBe(
    "catalogue",
  );
});
it("keeps the catalogue for visitors without course permissions", () =>
  expect(getRequestedCoursesView(new URLSearchParams())).toBe("catalogue"));
