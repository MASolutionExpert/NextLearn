import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";

import Quizzes from "./Quizzes.page";
import type { ReactNode } from "react";

vi.mock("~/hooks/usePermissions", () => ({ usePermissions: () => ({ hasAccess: true }) }));
const get = vi.hoisted(() => vi.fn());
vi.mock("~/api/api-client", () => ({ ApiClient: { instance: { get } } }));
vi.mock("~/api/queries/useCurrentUserSessionSuspense", () => ({
  useCurrentUserSessionSuspense: () => ({ data: { id: "owner" } }),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: "fa" } }),
}));
vi.mock("~/components/PageWrapper", () => ({
  PageWrapper: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));
vi.mock("~/components/PageHeader/PageHeader", () => ({ PageHeader: () => null }));
afterEach(cleanup);
it("filters localized quizzes and opens the original curriculum editor", async () => {
  const row = {
    courseId: "c",
    chapterId: "s",
    course: { fa: "ریاضی" },
    chapter: { en: "Chapter A" },
    language: "en",
  };
  get.mockImplementation((url: string) =>
    url.endsWith("/drafts")
      ? { data: { data: [] } }
      : {
          data: {
            data: [
              { ...row, lessonId: "q", lesson: { fa: "آزمون" } },
              { ...row, chapterId: "other", lesson: null, lessonId: null },
            ],
          },
        },
  );
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient()}>
        <Quizzes />
      </QueryClientProvider>
    </MemoryRouter>,
  );
  expect(await screen.findByText("آزمون")).toBeInTheDocument();
  expect(screen.getByText("Chapter A")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "quizLibrary.edit" })).toHaveAttribute(
    "href",
    "/admin/beta-courses/c?tab=Curriculum&language=en&lessonId=q",
  );
  expect(screen.getByRole("link", { name: "gradebook.results" })).toHaveAttribute(
    "href",
    "/course/c?tab=statistics&quizId=q&language=en",
  );
  const search = screen.getByRole("searchbox");
  fireEvent.change(search, { target: { value: "دوم" } });
  expect(screen.queryByRole("link")).toBeNull();
  fireEvent.change(search, { target: { value: "ریاضی" } });
  expect(screen.getByRole("link", { name: "quizLibrary.edit" })).toBeInTheDocument();
});
