import { PERMISSIONS, SYSTEM_ROLE_SLUGS } from "@repo/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, cleanup, screen, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { QuizGradeCell, parseMark } from "./QuizGradeCell";
const state = vi.hoisted(() => ({ save: vi.fn(), teacher: false }));
vi.mock("~/api/api-client", () => ({
  ApiClient: { api: { quizGradingControllerReviseGrade: state.save } },
}));
vi.mock("~/api/queries", () => ({
  useCurrentUser: () => ({
    data: {
      id: "editor",
      roleSlugs: [state.teacher ? SYSTEM_ROLE_SLUGS.TRAINER : SYSTEM_ROLE_SLUGS.CONTENT_CREATOR],
      permissions: [PERMISSIONS.COURSE_UPDATE_OWN, PERMISSIONS.COURSE_STATISTICS],
    },
  }),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: "fa" } }),
}));
afterEach(() => {
  cleanup();
  state.teacher = false;
  state.save.mockReset();
});
const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <QuizGradeCell
        disabled={false}
        row={{
          studentId: "learner",
          studentName: "نمونه",
          studentEmail: null,
          studentAvatarUrl: null,
          lessonId: "lesson",
          quizName: "lesson",
          attempts: 1,
          lastAttempt: "",
          quizScore: 50,
          percentage: 50,
          passed: true,
          totalGrade: 20,
          attemptId: "attempt",
          history: [],
        }}
      />
    </QueryClientProvider>,
  );
it("accepts Persian and Arabic decimals and rejects invalid marks", () => {
  expect(parseMark("۱۶٫۲۵", 20)).toBe(16.25);
  expect(parseMark("١٢,٥", 20)).toBe(12.5);
  for (const value of ["", "-2", "20.1", "۱۷.۱۲۳", "2e1"]) expect(parseMark(value, 20)).toBeNull();
});
it("sends the grade and observed revision from the current row", async () => {
  show();
  fireEvent.click(screen.getByText("gradebook.edit"));
  fireEvent.change(screen.getByLabelText(/gradebook.grade/), { target: { value: "۱۵٫۲۵" } });
  fireEvent.click(screen.getByText("gradebook.save"));
  await waitFor(() =>
    expect(state.save).toHaveBeenCalledWith("attempt", {
      grade: 15.25,
      expectedPercentage: 50,
      expectedTotal: 20,
      revision: 0,
      reason: undefined,
    }),
  );
});
it("does not offer corrections to a teacher", () => {
  state.teacher = true;
  show();
  expect(screen.queryByText("gradebook.edit")).toBeNull();
});
