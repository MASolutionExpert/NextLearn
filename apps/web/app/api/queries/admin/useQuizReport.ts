import { useQuery } from "@tanstack/react-query";
import { ApiClient } from "../../api-client";

export type ReportFilter = {
  courseId: string;
  lessonId: string;
  language: string;
  groupId?: string;
  search?: string;
};
export function useQuizReport({ courseId, lessonId, ...filters }: ReportFilter, enabled: boolean) {
  return useQuery({
    queryKey: ["quiz-report", courseId, lessonId, filters],
    enabled,
    gcTime: 0,
    retry: false,
    queryFn: async ({ signal }) =>
      (
        await ApiClient.api.courseStatisticsControllerQuizReport(courseId, lessonId, filters, {
          signal,
        })
      ).data.data,
  });
}

export async function downloadQuizReport(
  { courseId, lessonId, ...filters }: ReportFilter,
  format: "xlsx" | "pdf",
) {
  const response = await ApiClient.api.courseStatisticsControllerQuizReport(
    courseId,
    lessonId,
    { ...filters, format },
    { format: "blob" },
  );
  const file: unknown = response.data;
  if (
    !(file instanceof Blob) ||
    !file.size ||
    !file.type.includes(format === "xlsx" ? "spreadsheetml" : "pdf")
  )
    throw new Error("Invalid report");
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = "quiz-" + lessonId + "." + format;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}
