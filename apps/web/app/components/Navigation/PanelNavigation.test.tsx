import { describe, expect, it, vi, afterEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { render, screen, cleanup } from "@testing-library/react";
import { PERMISSIONS } from "@repo/shared";
import { QuickLinks } from "./QuickLinks";
import { restore, section, visit } from "./returns";

const fixture = vi.hoisted(() => ({ permissions: [] as string[] }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (k: string) => k }) }));
vi.mock("./usePanelMenu", () => ({
  usePanelMenu: () => ({
    user: { id: "a" },
    permissions: fixture.permissions,
    menuItems: [
      {
        title: "panel",
        items: [
          { label: "جلسات", link: "/meetings" },
          { label: "hidden", link: "/disabled", disabled: true },
          {
            label: "users",
            link: "/admin/users",
            accessRequirement: { anyOf: [PERMISSIONS.USER_MANAGE] },
          },
        ],
      },
    ],
  }),
}));
afterEach(() => {
  cleanup();
  fixture.permissions = [];
});
function search(query: string) {
  render(
    <MemoryRouter>
      <QuickLinks query={query} close={() => {}} />
    </MemoryRouter>,
  );
}
describe("panel navigation", () => {
  it("restores course view, page and filters through editor and tabs", () => {
    let trail = visit(undefined, "a", "/courses", "?view=catalogue&page=4");
    trail = visit(trail, "a", "/course/abc", "?tab=students");
    trail = visit(trail, "a", "/admin/beta-courses/123", "?tab=settings");
    expect(restore(trail, "/courses?view=table")).toBe("/courses?view=catalogue&page=4");
    expect(trail.course).toBe("/course/abc?tab=students");
  });
  it.each([
    "/admin/users",
    "/admin/groups",
    "/admin/categories",
    "/quiz-grading",
    "/admin/automations",
    "/super-admin/tenants",
  ])("preserves %s within the active account", (root) => {
    const parent = visit(undefined, "a", root, "?page=2");
    expect(restore(visit(parent, "a", root + "/abc", ""), root)).toBe(root + "?page=2");
    expect(restore(visit(parent, "b", root + "/abc", ""), root)).toBe(root);
  });
  it("keeps the quiz library as the editor source", () => {
    const trail = visit(
      visit(undefined, "a", "/admin/quizzes", "?q=demo"),
      "a",
      "/admin/beta-courses/1",
      "",
    );
    expect(trail.source).toBe("/admin/quizzes?q=demo");
  });
  it("resolves direct deep links", () => {
    expect(section("/live-training/abc/room")).toBe("/meetings");
    expect(section("/course/abc/lesson/123")).toBe("/courses");
    expect(restore({ root: "/admin/automations" }, "/admin/email-templates")).toBe(
      "/admin/automations?tab=email-templates",
    );
  });
  it("excludes disabled and forbidden shortcuts", () => {
    search("");
    expect(screen.queryByText("hidden")).toBeNull();
    expect(screen.queryByText("users")).toBeNull();
    expect(screen.queryByText("conference.title")).toBeNull();
  });
  it("matches Persian and Arabic spelling", () => {
    search("كلاس آنلاين");
    expect(screen.getByText("جلسات")).toHaveAttribute("href", "/meetings");
  });
  it("links administrators directly to engine settings", () => {
    fixture.permissions.push(PERMISSIONS.ENV_MANAGE);
    search("BBB");
    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      "/settings?tab=environments#liveTraining",
    );
  });
});
