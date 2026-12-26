import { ChartColumn, Printer, Download } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  useQuizReport,
  downloadQuizReport,
  type ReportFilter,
} from "~/api/queries/admin/useQuizReport";
import { Pagination } from "~/components/Pagination/Pagination";
import { Button } from "~/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import type { QuizReportResponse } from "~/api/generated-api";

type Report = QuizReportResponse["data"];
export function printQuizReport(report: Report) {
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;left:-10000px;width:1100px;height:800px;border:0";
  frame.setAttribute("aria-hidden", "true");
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;
  doc.dir = report.fa ? "rtl" : "ltr";
  const style = doc.createElement("style");
  style.textContent =
    "@page{size:A4 landscape;margin:12mm}body{font:12px sans-serif}h2{break-after:avoid}table{width:100%;border-collapse:collapse;table-layout:fixed}td,th{padding:5px;border:1px solid #999;text-align:start;overflow-wrap:anywhere;white-space:pre-wrap}tr{break-inside:avoid}";
  doc.head.appendChild(style);
  doc.title = report.title;
  doc.body.appendChild(doc.createElement("h1")).textContent = report.title;
  for (const section of report.sections) {
    doc.body.appendChild(doc.createElement("h2")).textContent = section.title;
    const table = doc.body.appendChild(doc.createElement("table"));
    const header = table.createTHead().insertRow();
    for (const label of section.columns)
      header.appendChild(doc.createElement("th")).textContent = label;
    const body = table.createTBody();
    for (const row of section.rows) {
      const tr = body.insertRow();
      for (const value of row)
        tr.insertCell().appendChild(doc.createElement("bdi")).textContent = String(value);
    }
  }
  const target = frame.contentWindow!;
  target.onafterprint = () => frame.remove();
  window.setTimeout(() => frame.remove(), 120000);
  target.focus();
  target.print();
}

export function QuizReport({ filters }: { filters: ReportFilter }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(1);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const { data, isLoading, isError, refetch } = useQuizReport(filters, open);
  const section = data?.sections[active];
  const download = async (format: "xlsx" | "pdf") => {
    setBusy(true);
    setFailed(false);
    try {
      await downloadQuizReport(filters, format);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="mb-4 space-y-3 rounded-xl border bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}>
          <ChartColumn className="me-2 size-4" />
          {t("quizReport.title")}
        </Button>
        {open && data && (
          <div className="flex flex-wrap gap-2">
            {(["xlsx", "pdf"] as const).map((format) => (
              <Button
                key={format}
                disabled={busy}
                size="sm"
                variant="outline"
                onClick={() => download(format)}
              >
                <Download className="me-1 size-4" />
                {format === "xlsx" ? "Excel" : "PDF"}
              </Button>
            ))}
            <Button size="sm" onClick={() => printQuizReport(data)}>
              <Printer className="me-1 size-4" />
              {t("quizReport.print")}
            </Button>
          </div>
        )}
      </div>
      {open && (
        <>
          {isLoading && <p role="status">{t("quizLibrary.loading")}</p>}
          {isError && <Button onClick={() => refetch()}>{t("gradebook.retry")}</Button>}
          {failed && <p role="alert">{t("quizReport.failed")}</p>}
          {data && section && (
            <>
              <h3 className="font-semibold">
                <bdi>{data.title}</bdi>
              </h3>
              <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {data.sections[0].columns.map((label, i) => (
                  <div className="rounded-lg bg-neutral-50 p-3" key={label}>
                    <dt className="text-sm text-neutral-600">{label}</dt>
                    <dd className="text-2xl font-semibold tabular-nums">
                      {data.sections[0].rows[0][i]}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="text-sm text-neutral-600">{t("quizReport.scope")}</p>
              <div className="flex flex-wrap gap-2">
                {data.sections.slice(1).map((s, i) => (
                  <Button
                    size="sm"
                    key={s.title}
                    variant={active === i + 1 ? "default" : "outline"}
                    aria-pressed={active === i + 1}
                    onClick={() => {
                      setActive(i + 1);
                      setPage(1);
                    }}
                  >
                    {s.title}
                  </Button>
                ))}
              </div>
              {section.rows.length ? (
                <>
                  <div className="overflow-x-auto">
                    <Table aria-label={section.title}>
                      <TableHeader>
                        <TableRow>
                          {section.columns.map((label) => (
                            <TableHead className="whitespace-nowrap" key={label}>
                              {label}
                            </TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {section.rows.slice((page - 1) * 20, page * 20).map((row, index) => (
                          <TableRow key={index}>
                            {row.map((v, j) => (
                              <TableCell
                                key={j}
                                className="min-w-24 max-w-80 whitespace-pre-wrap break-words"
                              >
                                <bdi>{v}</bdi>
                              </TableCell>
                            ))}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  {section.rows.length > 20 && (
                    <Pagination
                      currentPage={page}
                      itemsPerPage={20}
                      totalItems={section.rows.length}
                      canChangeItemsPerPage={false}
                      onPageChange={setPage}
                    />
                  )}
                </>
              ) : (
                <p>{t("gradebook.empty")}</p>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
