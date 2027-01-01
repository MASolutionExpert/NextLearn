import { PERMISSIONS } from "@repo/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { PermissionsMatrix } from "./PermissionsMatrix";

const props = {
  roles: [{ slug: "admin", label: "Admin", permissions: [PERMISSIONS.USER_MANAGE] }],
  permissionsOrder: [PERMISSIONS.USER_MANAGE, PERMISSIONS.COURSE_READ],
  formatPermissionDescription: (key: string) => key,
  formatGroupLabel: (group: string) => group,
};

it("mounts additional read-only permission groups on demand", () => {
  render(<PermissionsMatrix {...props} />);
  expect(screen.getByText(PERMISSIONS.USER_MANAGE)).toBeVisible();
  expect(screen.queryByText(PERMISSIONS.COURSE_READ)).toBeNull();
  const button = screen.getByRole("button", { name: /course/ });
  fireEvent.click(button);
  expect(button).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByText(PERMISSIONS.COURSE_READ)).toBeVisible();
  fireEvent.click(button);
  expect(screen.queryByText(PERMISSIONS.COURSE_READ)).toBeNull();
});

it("keeps all editable permission inputs mounted", () => {
  render(
    <PermissionsMatrix {...props} control={(key) => <input type="checkbox" aria-label={key} />} />,
  );
  expect(screen.getAllByRole("checkbox")).toHaveLength(2);
  expect(screen.queryByRole("button")).toBeNull();
});
