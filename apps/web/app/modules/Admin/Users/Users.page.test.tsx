import { PERMISSIONS as P, SYSTEM_ROLE_SLUGS as R } from "@repo/shared";
import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";

import { renderWith } from "~/utils/testUtils";
import { USERS_PAGE_HANDLES as H } from "../../../../e2e/data/users/handles";
import Users from "./Users.page";

import type { ReactNode } from "react";

const session = vi.hoisted(() => ({ permissions: [] as string[] }));
vi.mock("~/api/queries/useCurrentUserSessionSuspense", () => ({
  useCurrentUserSessionSuspense: () => ({ data: session }),
}));
vi.mock("~/api/queries/admin/useRoles", () => ({ useRoles: () => ({ data: [] }) }));
vi.mock("~/api/queries/admin/useGroups", () => ({ useGroupsQuery: () => ({ data: [] }) }));
vi.mock("~/api/queries/useUsers", () => ({
  useAllUsers: () => ({ data: { data: [], pagination: { totalItems: 0, perPage: 10 } } }),
}));
vi.mock("~/components/PageWrapper", () => ({
  PageWrapper: ({ children }: { children: ReactNode }) => children,
}));

it.each(["admin", "operator", "trainer"])("uses the shared Users table for %s", async (role) => {
  session.permissions =
    role === "admin"
      ? [P.USER_MANAGE, P.GROUP_READ]
      : role === "operator"
        ? [
            P.USER_DIRECTORY_READ,
            P.USER_IMPORT,
            P.USER_CREATE_STUDENT,
            P.USER_CREATE_TRAINER,
            P.GROUP_READ,
          ]
        : [P.USER_DIRECTORY_READ];
  renderWith({ withQuery: true }).render(
    <MemoryRouter initialEntries={["/admin/users"]}>
      <Users />
    </MemoryRouter>,
  );
  expect(screen.getByTestId(H.PAGE)).toBeVisible();
  expect(screen.getByTestId(H.TABLE)).toBeVisible();
  expect(!!screen.queryByTestId(H.PERMISSIONS_MATRIX_BUTTON)).toBe(role === "admin");
  expect(!!screen.queryByTestId(H.CREATE_BUTTON)).toBe(role !== "trainer");
  expect(!!screen.queryByTestId(H.IMPORT_BUTTON)).toBe(role !== "trainer");
  if (role === "operator") {
    await userEvent.setup().click(screen.getByTestId(H.IMPORT_BUTTON));
    expect(await screen.findByText([R.STUDENT, R.TRAINER].join(", "))).toBeVisible();
  }
});
