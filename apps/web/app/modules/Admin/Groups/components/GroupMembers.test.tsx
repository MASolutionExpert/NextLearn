import { PERMISSIONS } from "@repo/shared";
import { screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { it, expect, vi } from "vitest";
import { renderWith } from "~/utils/testUtils";
import { GroupMembers } from "./GroupMembers";
const { add, permissions } = vi.hoisted(() => ({
  add: vi.fn().mockResolvedValue({}),
  permissions: [] as string[],
}));
vi.mock("~/api/api-client", () => ({ ApiClient: { api: { groupControllerSetUserGroups: add } } }));
vi.mock("~/api/queries/useCurrentUserSessionSuspense", () => ({
  useCurrentUserSessionSuspense: () => ({ data: { permissions } }),
}));
vi.mock("~/api/queries/useUsers", () => ({
  useAllUsers: () => ({
    data: {
      pagination: { totalItems: 1 },
      data: [{ id: "learner", firstName: "Sara", lastName: "Test", groups: [] }],
    },
  }),
}));
vi.mock("../../Users/CreateNewUser.page", () => ({
  UserCreationForm: ({ groupId }: { groupId: string }) => <p>{groupId}</p>,
}));
vi.mock("../../Users/components/ImportUsersModal/ImportUsersModal", () => ({
  ImportUsersModal: ({ groupId }: { groupId: string }) => <p>{groupId}</p>,
}));
it("hides group membership actions without permission", () => {
  permissions.length = 0;
  renderWith({ withQuery: true }).render(<GroupMembers groupId="target" />);
  expect(screen.queryByRole("button")).toBeNull();
});
it("appends the chosen account and keeps the selected group for direct creation", async () => {
  permissions.push(PERMISSIONS.GROUP_MANAGE, PERMISSIONS.USER_MANAGE);
  const user = userEvent.setup();
  renderWith({ withQuery: true }).render(<GroupMembers groupId="target" initialAction="add" />);
  await user.type(await screen.findByRole("searchbox"), "09121234567");
  await screen.findByText("Sara Test");
  await user.click(screen.getByRole("button", { name: "Add user" }));
  await waitFor(() =>
    expect(add).toHaveBeenCalledWith(["target"], { userId: "learner", mode: "append" }),
  );
  await user.click(screen.getByRole("button", { name: "Create new" }));
  expect(await screen.findByText("target")).toBeInTheDocument();
});
