import { StreamableFile } from "@nestjs/common";
import puppeteer from "puppeteer";
import writeXlsxFile from "write-excel-file/node";
import type { SheetData, Cell } from "write-excel-file";
import type { buildQuizReport } from "./quiz-report";

type Report = ReturnType<typeof buildQuizReport>;
const escape = (value: string | number) =>
  String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const cell = (value: number | string): Cell =>
  typeof value === "number"
    ? { type: Number, value }
    : { type: String, value: value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "") };
export function quizReportHtml(report: Report) {
  return `<!DOCTYPE html><html dir="${report.fa ? "rtl" : "ltr"}"><meta charset="utf-8"><style>
body{font:12px "DejaVu Sans",sans-serif;color:#142d42}h1{font-size:19px}h2{font-size:15px;break-after:avoid}
table{width:100%;border-collapse:collapse;table-layout:fixed}td,th{border:1px solid #d6e1ea;padding:6px;overflow-wrap:anywhere;white-space:pre-wrap;text-align:start}thead{background:#e5f1f3}tr{break-inside:avoid}tbody tr:nth-child(even){background:#f6fafb}
</style><h1>${escape(report.title)}</h1>${report.sections.map((s) => `<h2>${escape(s.title)}</h2><table><thead><tr>${s.columns.map((c) => `<th>${escape(c)}</th>`).join("")}</tr></thead><tbody>${s.rows.map((r) => `<tr>${r.map((v) => `<td><bdi>${escape(v)}</bdi></td>`).join("")}</tr>`).join("")}</tbody></table>`).join("")}</html>`;
}
export async function exportQuizReport(
  report: Report,
  format: "xlsx" | "pdf",
  filename: "quiz-report" | "attendance" = "quiz-report",
) {
  if (format === "xlsx") {
    const sheets: SheetData[] = report.sections.map((s) => [
      [{ value: report.title, type: String, fontWeight: "bold" }],
      s.columns.map((v) => ({
        value: v,
        type: String,
        fontWeight: "bold",
        backgroundColor: "#DBEEF1",
      })),
      ...s.rows.map((row) => row.map(cell)),
    ]);
    const buffer = await writeXlsxFile(sheets, {
      sheets: report.sections.map((s) => s.title),
      buffer: true,
      stickyRowsCount: 2,
      columns: report.sections.map((s) => s.columns.map((_, i) => ({ width: i === 0 ? 36 : 24 }))),
    });
    return new StreamableFile(buffer, {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      disposition: `attachment; filename="${filename}.xlsx"`,
    });
  }
  const browser = await puppeteer.launch({
    headless: true,
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || puppeteer.executablePath(),
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
  });
  try {
    const page = await browser.newPage();
    await page.setJavaScriptEnabled(false);
    await page.setOfflineMode(true);
    await page.setContent(quizReportHtml(report), { waitUntil: "load" });
    const file = await page.pdf({
      format: "A4",
      landscape: true,
      printBackground: true,
      margin: { top: "12mm", bottom: "12mm", left: "10mm", right: "10mm" },
    });
    return new StreamableFile(Buffer.from(file), {
      type: "application/pdf",
      disposition: 'inline; filename="quiz-report.pdf"',
    });
  } finally {
    await browser.close();
  }
}
