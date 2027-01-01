import { DEFAULT_REPORT_SORT, REPORT_SORT_DIRECTIONS, REPORT_SORT_FIELDS } from "@repo/shared";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRoutesStub } from "react-router";
import { expect, it, vi } from "vitest";

import ReportsPage from "./Reports.page";

const scoreAscending = {
  sortBy: REPORT_SORT_FIELDS.SCORE,
  sortDirection: REPORT_SORT_DIRECTIONS.ASC,
};

const { report, createExport } = vi.hoisted(() => ({
  report: vi.fn(),
  createExport: vi.fn().mockResolvedValue({ id: "export" }),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ i18n: { dir: () => "rtl", language: "fa" }, t: (key: string) => key }),
}));
vi.mock("~/hooks/usePermissions", () => ({ usePermissions: () => ({ hasAccess: true }) }));
vi.mock("~/components/PageWrapper", () => ({
  PageWrapper: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("~/api/queries/useReportResult", () => ({
  useReportResult: (query: unknown) => {
    report(query);
    return {
      data: {
        rows: [],
        total: 50,
        page: 1,
        pageSize: 10,
        capturedAt: "2026-01-01",
        breakdowns: { groups: [], courses: [], paths: [] },
      },
    };
  },
}));
vi.mock("~/api/queries/useReportOptions", () => ({ useReportOptions: () => ({}) }));
vi.mock("~/api/queries/useReportConfigurations", () => ({
  useReportConfigurations: () => ({ data: [] }),
}));
vi.mock("~/api/queries/useReportExportStatus", () => ({ useReportExportStatus: () => ({}) }));
vi.mock("~/api/mutations/useCreateReportExport", () => ({
  useCreateReportExport: () => ({ mutateAsync: createExport }),
}));
vi.mock("~/api/mutations/useCreateReportConfiguration", () => ({
  useCreateReportConfiguration: () => ({ mutateAsync: vi.fn() }),
}));
vi.mock("~/api/mutations/useUpdateReportConfiguration", () => ({
  useUpdateReportConfiguration: () => ({ mutateAsync: vi.fn() }),
}));
vi.mock("~/api/mutations/useDeleteReportConfiguration", () => ({
  useDeleteReportConfiguration: () => ({ mutateAsync: vi.fn() }),
}));
vi.mock("~/api/mutations/useDownloadReportExport", () => ({
  useDownloadReportExport: () => ({ mutateAsync: vi.fn() }),
}));
vi.mock("~/modules/Reports/components/ReportMetrics", () => ({
  ReportHeadlineMetrics: () => null,
  ReportOutcomeMetrics: () => null,
}));
vi.mock("~/modules/Reports/components/ReportBreakdownChart", () => ({
  ReportBreakdownChart: () => null,
}));
vi.mock("~/modules/Reports/components/ReportCourseActivity", () => ({
  ReportCourseActivity: ({
    onPeriodChange,
  }: {
    onPeriodChange: (period: { from: string; to: string }) => void;
  }) => (
    <button onClick={() => onPeriodChange({ from: "2026-01-01", to: "2026-01-31" })}>
      january activity
    </button>
  ),
}));
vi.mock("~/modules/Reports/components/ReportCourseResultsTable", () => ({
  ReportCourseResultsTable: () => null,
}));
vi.mock("~/modules/Reports/components/ReportResultsTable", () => ({
  ReportResultsTable: ({
    onSortChange,
    onPageChange,
  }: {
    onSortChange: (sort: unknown) => void;
    onPageChange: (page: number) => void;
  }) => (
    <>
      <button onClick={() => onPageChange(3)}>third page</button>
      <button onClick={() => onSortChange(scoreAscending)}>sort score</button>
    </>
  ),
}));

const singleCourseConfiguration = encodeURIComponent(
  JSON.stringify({
    view: "course",
    timezone: "UTC",
    subject: { id: "course-id", name: "Course", type: "course" },
    groupIds: [],
    filters: { join: "and", conditions: [], groups: [] },
  }),
);

it("sends the selected activity period with the existing applied scope and keeps it when paging", async () => {
  const Stub = createRoutesStub([{ path: "/reports", Component: ReportsPage }]);
  render(<Stub initialEntries={[`/reports?reportConfig=${singleCourseConfiguration}`]} />);
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: "january activity" }));
  expect(report).toHaveBeenLastCalledWith(
    expect.objectContaining({
      activityPeriod: { from: "2026-01-01", to: "2026-01-31" },
      groupIds: [],
      page: 1,
    }),
  );
  await user.click(screen.getByRole("button", { name: "third page" }));
  expect(report).toHaveBeenLastCalledWith(
    expect.objectContaining({
      activityPeriod: { from: "2026-01-01", to: "2026-01-31" },
      page: 3,
    }),
  );
});

it("requests latest activity initially, resets pagination on sort and exports the active server order", async () => {
  const Stub = createRoutesStub([{ path: "/reports", Component: ReportsPage }]);
  render(<Stub initialEntries={["/reports"]} />);
  await waitFor(() =>
    expect(report).toHaveBeenLastCalledWith(
      expect.objectContaining({ ...DEFAULT_REPORT_SORT, page: 1 }),
    ),
  );
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "third page" }));
  expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ page: 3 }));
  await user.click(screen.getByRole("button", { name: "sort score" }));
  expect(report).toHaveBeenLastCalledWith(expect.objectContaining({ ...scoreAscending, page: 1 }));
  await user.click(screen.getByRole("button", { name: "reports.exports.exportSpreadsheet" }));
  expect(createExport).toHaveBeenCalledWith(
    expect.objectContaining({
      query: expect.objectContaining({ ...scoreAscending, page: 1 }),
    }),
  );
});

it.each(["touch", "mouse"])(
  "scrolls RTL tabs on %s drag without switching reports",
  async (pointerType) => {
    const Stub = createRoutesStub([{ path: "/reports", Component: ReportsPage }]);
    render(<Stub initialEntries={["/reports"]} />);
    const strip = await screen.findByTestId("report-strip");
    const tab = screen
      .getAllByRole("tab")
      .find((element) => element.getAttribute("aria-selected") === "false");
    if (!tab) throw new Error("Missing inactive report");
    Object.assign(strip, { hasPointerCapture: () => false, setPointerCapture: vi.fn() });
    const pointer = (type: string, clientX: number) =>
      fireEvent(
        tab,
        Object.assign(new MouseEvent(type, { bubbles: true, clientX, buttons: 1 }), {
          pointerId: 1,
          isPrimary: true,
          pointerType,
        }),
      );
    pointer("pointerdown", 30);
    fireEvent.mouseDown(tab);
    pointer("pointermove", 120);
    pointer("pointerup", 120);
    fireEvent.click(tab, { detail: 1 });
    expect(strip.scrollLeft).toBe(-90);
    expect(tab).toHaveAttribute("aria-selected", "false");
  },
);

it("continues a horizontal swipe after pointer cancellation and ignores vertical touch", async () => {
  const Stub = createRoutesStub([{ path: "/reports", Component: ReportsPage }]);
  render(<Stub initialEntries={["/reports"]} />);
  const strip = await screen.findByTestId("report-strip");
  const start = () => fireEvent.touchStart(strip, { touches: [{ clientX: 40, clientY: 100 }] });
  start();
  fireEvent.touchMove(strip, { touches: [{ clientX: 44, clientY: 155 }] });
  expect(strip.scrollLeft).toBe(0);
  start();
  fireEvent.pointerCancel(strip);
  fireEvent.touchMove(strip, { touches: [{ clientX: 145, clientY: 104 }] });
  expect(strip.scrollLeft).toBe(-105);
});
