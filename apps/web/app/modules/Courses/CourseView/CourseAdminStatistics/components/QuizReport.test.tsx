import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { QuizReport, printQuizReport } from "./QuizReport";
const state = vi.hoisted(() => ({
  download: vi.fn(),
  report: {
    title: "دوره",
    fa: true,
    sections: [
      { title: "آمار", columns: ["ثبت نام"], rows: [[21]] },
      {
        title: "فهرست",
        columns: ["نام"],
        rows: Array.from({ length: 21 }, (_, i) => ["دانشجو " + i]),
      },
      { title: "پاسخ‌ها", columns: ["محتوا"], rows: [["<script>test</script>"]] },
    ],
  },
}));
vi.mock("~/api/queries/admin/useQuizReport", () => ({
  useQuizReport: (_: unknown, open: boolean) => ({ data: open ? state.report : null }),
  downloadQuizReport: state.download,
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (v: string) => v, i18n: { language: "fa" } }),
}));
afterEach(cleanup);
it("renders one page at a time and exports the same quiz and filters", async () => {
  const filters = {
    courseId: "course",
    lessonId: "quiz",
    language: "fa",
    groupId: "group",
    search: "test",
  };
  render(<QuizReport filters={filters} />);
  fireEvent.click(screen.getByText("quizReport.title"));
  expect(screen.getByText("دانشجو 0")).toBeInTheDocument();
  expect(screen.queryByText("دانشجو 20")).toBeNull();
  fireEvent.click(screen.getByText("پاسخ‌ها"));
  expect(screen.getByText("<script>test</script>")).toBeInTheDocument();
  fireEvent.click(screen.getByText("Excel"));
  await waitFor(() => expect(screen.getByText("Excel")).toBeEnabled());
  expect(state.download).toHaveBeenCalledWith(filters, "xlsx");
});
it("prints all rows as text in RTL without executing submitted markup", () => {
  const original = document.createElement.bind(document);
  const frame = original("iframe");
  const append = document.body.appendChild.bind(document.body);
  const insert = vi.spyOn(document.body, "appendChild").mockImplementation(((node: Node) => {
    const actual = append(node);
    if (node === frame) {
      frame.contentWindow!.print = vi.fn();
      frame.contentWindow!.focus = vi.fn();
    }
    return actual;
  }) as typeof document.body.appendChild);
  const spy = vi
    .spyOn(document, "createElement")
    .mockImplementation(((tag: string) =>
      tag === "iframe" ? frame : original(tag)) as typeof document.createElement);
  try {
    printQuizReport(state.report);
    expect(frame.contentDocument?.querySelectorAll("tbody tr")).toHaveLength(23);
    expect(frame.contentDocument?.dir).toBe("rtl");
    expect(frame.contentDocument?.querySelector("script")).toBeNull();
  } finally {
    spy.mockRestore();
    insert.mockRestore();
    frame.remove();
  }
});
