import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Download, RefreshCw } from "lucide-react";
import { ApiClient } from "~/api/api-client";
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

type Attendance = QuizReportResponse["data"] & {
  sessions: { id: string; title: string; start: string; end: string | null }[];
  sessionId?: string;
};
export function AttendanceReport({
  training = false,
  courseId,
  language,
  groupId,
  search,
}: {
  training?: boolean;
  courseId: string;
  language: string;
  groupId?: string;
  search?: string;
}) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<string>();
  const path = training
    ? "/api/meetings/" + courseId + "/attendance"
    : "/api/course/" + courseId + "/statistics/attendance";
  const query = { language, groupId, sessionId: selected };
  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["attendance", path, query],
    gcTime: 0,
    retry: false,
    queryFn: async ({ signal }) =>
      (
        await ApiClient.request<{ data: Attendance }>({
          path,
          method: "GET",
          query,
          signal,
          format: "json",
        })
      ).data.data,
  });
  const download = useMutation({
    mutationFn: async () => {
      const file = (
        await ApiClient.request<Blob>({
          path,
          method: "GET",
          query: { ...query, sessionId: data?.sessionId, format: "xlsx" },
          format: "blob",
        })
      ).data;
      if (!file.type.includes("spreadsheetml")) throw Error("Invalid file");
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = "attendance-" + data?.sessionId + ".xlsx";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    },
  });
  const session = data?.sessions.find((x) => x.id === data.sessionId);
  const summary = data?.sections[0];
  const entries =
    summary?.rows.filter(
      (r) =>
        !search || String(r[0]).toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()),
    ) ?? [];
  const present = entries.filter((r) => Number(r[2]) > 0).length;
  return (
    <section className="min-w-0 space-y-4 rounded-xl border bg-white p-3 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <select
          className="h-10 min-w-0 max-w-full flex-1 truncate rounded-lg border px-3 text-sm"
          aria-label={t("classroom.title")}
          value={session?.id ?? ""}
          onChange={(e) => setSelected(e.target.value)}
        >
          {!session && <option value="">—</option>}
          {data?.sessions.map((s) => (
            <option key={s.id} value={s.id}>
              {new Date(s.start).toLocaleString(language)} · {s.title}
            </option>
          ))}
        </select>
        <Button
          variant="outline"
          aria-label={t("classroom.refresh")}
          disabled={isFetching}
          onClick={() => void refetch()}
        >
          <RefreshCw size={16} />
        </Button>
        <Button disabled={!session || download.isPending} onClick={() => download.mutate()}>
          <Download size={16} /> {t("classroom.export")}
        </Button>
      </div>
      {(isError || download.isError) && <p role="alert">{t("classroom.error")}</p>}
      {isLoading ? (
        <p>…</p>
      ) : !summary ? (
        !isError && <p>{t("classroom.empty")}</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-3 text-sm font-medium">
            <span className="rounded-lg bg-emerald-50 px-3 py-2 text-emerald-900">
              {t("classroom.present")} · {present}
            </span>
            <span className="rounded-lg bg-neutral-100 px-3 py-2">
              {t(session?.end ? "classroom.absent" : "classroom.pending")} ·{" "}
              {entries.length - present}
            </span>
          </div>
          <p className="text-xs text-neutral-600">
            {t(training ? "meetings.scope" : "classroom.scope")}
          </p>
          <Table className="min-w-[45rem]">
            <TableHeader>
              <TableRow>
                {summary.columns.slice(0, 6).map((c) => (
                  <TableHead key={c} className="text-start">
                    {c}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((row) => (
                <TableRow key={row[6]}>
                  {row.slice(0, 6).map((value, i) => (
                    <TableCell key={i} className="max-w-56 break-words text-start">
                      <bdi>
                        {(i === 3 || i === 4) && value !== "—"
                          ? String(value).replace("T", " ").slice(0, 19)
                          : value}
                      </bdi>
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
      )}
    </section>
  );
}
