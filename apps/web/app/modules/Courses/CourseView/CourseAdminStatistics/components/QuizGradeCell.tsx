import { PERMISSIONS, SYSTEM_ROLE_SLUGS } from "@repo/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ApiClient } from "~/api/api-client";
import { useCurrentUser } from "~/api/queries";
import { COURSE_STUDENTS_QUIZ_RESULTS_QUERY_KEY } from "~/api/queries/admin/useCourseStudentsQuizResults";
import { COURSE_AVERAGE_SCORE_PER_QUIZ_QUERY_KEY } from "~/api/queries/admin/useCourseAverageScorePerQuiz";
import { COURSE_STATISTICS_QUERY_KEY } from "~/api/queries/admin/useCourseStatistics";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";

import type { GetCourseStudentsQuizResultsResponse } from "~/api/generated-api";

type Row = GetCourseStudentsQuizResultsResponse["data"][number];
const scaled = (percentage: number, total: number) =>
  Number(((percentage * total) / 100).toFixed(2));
export function parseMark(value: string, total: number) {
  const normalized = value
    .trim()
    .replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) & 15))
    .replace(/[٫,]/, ".");
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  const mark = Number(normalized);
  return mark <= total ? mark : null;
}
export function QuizGradeCell({ row, disabled }: { row: Row; disabled: boolean }) {
  const { t, i18n } = useTranslation();
  const { data: actor } = useCurrentUser();
  const client = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [reason, setReason] = useState("");
  const latest = row.history[0];
  const grade =
    latest?.totalGrade === row.totalGrade ? latest.grade : scaled(row.percentage, row.totalGrade);
  const [value, setValue] = useState(String(grade));
  const mark = parseMark(value, row.totalGrade);
  const canEdit =
    row.attemptId &&
    actor &&
    actor.id !== row.studentId &&
    !actor.isSupportMode &&
    actor.roleSlugs.some(
      (r) => r === SYSTEM_ROLE_SLUGS.ADMIN || r === SYSTEM_ROLE_SLUGS.CONTENT_CREATOR,
    ) &&
    actor.permissions.includes(PERMISSIONS.COURSE_STATISTICS) &&
    actor.permissions.some(
      (p) => p === PERMISSIONS.COURSE_UPDATE || p === PERMISSIONS.COURSE_UPDATE_OWN,
    );
  const refresh = () =>
    Promise.all(
      [
        COURSE_STUDENTS_QUIZ_RESULTS_QUERY_KEY,
        COURSE_AVERAGE_SCORE_PER_QUIZ_QUERY_KEY,
        COURSE_STATISTICS_QUERY_KEY,
      ]
        .map((key) => client.invalidateQueries({ queryKey: [key] }))
        .concat(client.invalidateQueries({ queryKey: ["quiz-report"] })),
    );
  const save = useMutation({
    mutationFn: async (grade: number) =>
      ApiClient.api.quizGradingControllerReviseGrade(row.attemptId!, {
        grade,
        expectedPercentage: row.percentage,
        expectedTotal: row.totalGrade,
        revision: latest?.revision ?? 0,
        reason: reason.trim() || undefined,
      }),
    onSuccess: async () => {
      setEditing(false);
      await refresh();
    },
  });
  const conflict = isAxiosError(save.error) && save.error.response?.status === 409;
  return (
    <div className="flex min-w-36 flex-col items-start gap-1">
      <span dir="ltr" className="font-semibold tabular-nums text-neutral-950">
        {grade} / {row.totalGrade}
      </span>
      {latest && (
        <>
          <span className="text-xs text-neutral-600">
            {t("gradebook.original")}{" "}
            <bdi dir="ltr">
              {scaled(latest.originalPercentage, latest.totalGrade)} / {latest.totalGrade}
            </bdi>
          </span>
          <details className="max-w-72 whitespace-normal">
            <summary className="cursor-pointer text-sm">
              {t("gradebook.history")} ({row.history.length})
            </summary>
            <ol>
              {row.history.map((change) => (
                <li key={change.revision} className="space-y-1 border-b py-2 text-sm">
                  <div>
                    <bdi>{change.editor}</bdi> ·{" "}
                    <time dateTime={change.createdAt}>
                      {new Date(change.createdAt).toLocaleString(i18n.language)}
                    </time>
                  </div>
                  <div>
                    {t("gradebook.before")}{" "}
                    <bdi>{scaled(change.previousPercentage, change.totalGrade)}</bdi> ·{" "}
                    {t("gradebook.after")}{" "}
                    <bdi dir="ltr">
                      {change.grade} / {change.totalGrade}
                    </bdi>
                  </div>
                  {change.reason && (
                    <p dir="auto" className="break-words">
                      {change.reason}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </details>
        </>
      )}
      {canEdit &&
        (editing ? (
          <form
            className="w-64 space-y-2 whitespace-normal"
            onSubmit={(event) => {
              event.preventDefault();
              if (!disabled && mark !== null && mark !== grade && !save.isPending && !conflict)
                save.mutate(mark);
            }}
          >
            <Input
              autoFocus
              dir="ltr"
              inputMode="decimal"
              fieldSize="sm"
              value={value}
              aria-label={t("gradebook.grade") + " — " + row.studentName}
              aria-invalid={mark === null}
              onChange={(event) => setValue(event.target.value)}
            />
            {mark === null && (
              <p role="alert" className="text-red-700">
                {t("gradebook.invalid")}
              </p>
            )}
            <Input
              dir="auto"
              fieldSize="sm"
              value={reason}
              maxLength={500}
              placeholder={t("gradebook.reason")}
              aria-label={t("gradebook.reason")}
              onChange={(event) => setReason(event.target.value)}
            />
            <p className="text-xs text-neutral-600">{t("gradebook.note")}</p>
            {save.isError && (
              <p role="alert">{t(conflict ? "gradebook.conflict" : "gradebook.error")}</p>
            )}
            <div className="flex gap-2">
              {conflict ? (
                <Button type="button" onClick={() => refresh()}>
                  {t("gradebook.retry")}
                </Button>
              ) : (
                <Button
                  type="submit"
                  disabled={disabled || mark === null || mark === grade || save.isPending}
                >
                  {t("gradebook.save")}
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                disabled={save.isPending}
                onClick={() => setEditing(false)}
              >
                {t("gradebook.cancel")}
              </Button>
            </div>
          </form>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || save.isPending}
            onClick={() => {
              setValue(String(grade));
              setReason("");
              save.reset();
              setEditing(true);
            }}
          >
            {t("gradebook.edit")}
          </Button>
        ))}
    </div>
  );
}
