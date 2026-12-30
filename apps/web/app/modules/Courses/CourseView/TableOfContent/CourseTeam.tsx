import { useCurrentUser } from "~/api/queries";
import { canUpdateCourseByAuthor } from "~/modules/Courses/context/CourseAccessProvider";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "~/components/ui/button";
import { ApiClient } from "~/api/api-client";
import { LIVE_TRAINING_QUERY_KEY } from "~/api/queries/live-training/useLiveTraining";
type Teacher = { id: string; name: string; assigned: boolean };
export function Faculty({
  courseId,
  operators = false,
}: {
  courseId: string;
  operators?: boolean;
}) {
  const { t } = useTranslation();
  const [q, search] = useState("");
  const [open, expand] = useState(false);
  const cache = useQueryClient();
  const kind = operators ? "operators" : "faculty";
  const path = "/api/course/" + courseId + "/faculty";
  const result = useQuery({
    queryKey: ["faculty", courseId, kind, q],
    gcTime: 0,
    retry: false,
    queryFn: async ({ signal }) =>
      (
        await ApiClient.request<{ data: Teacher[] }>({
          path,
          method: "GET",
          format: "json",
          query: { q, kind },
          signal,
        })
      ).data.data,
  });
  const change = useMutation({
    mutationFn: (u: Teacher) =>
      ApiClient.request({
        path: path + "/" + u.id,
        method: "PUT",
        query: { kind },
        body: { assigned: !u.assigned },
        format: "json",
      }),
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ["faculty", courseId, kind] });
      await cache.invalidateQueries({ queryKey: LIVE_TRAINING_QUERY_KEY });
    },
  });
  return (
    <section
      data-testid={"course-" + kind}
      className="my-3 grid min-w-0 gap-3 rounded-xl border p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>{t(operators ? "meetings.operators" : "meetings.faculty")}</strong>
        <Button size="sm" type="button" variant="outline" onClick={() => expand(!open)}>
          {t(open ? "meetings.close" : "meetings.add")}
        </Button>
      </div>
      {open && (
        <input
          className="w-full rounded border p-2"
          value={q}
          maxLength={100}
          type="search"
          placeholder={t(operators ? "meetings.findOperator" : "meetings.find")}
          aria-label={t(operators ? "meetings.findOperator" : "meetings.find")}
          onChange={(e) => search(e.target.value)}
        />
      )}
      {(result.isError || change.isError) && <p role="alert">{t("classroom.error")}</p>}
      <div className="grid max-h-60 gap-2 overflow-auto">
        {result.data
          ?.filter((u) => u.assigned || open)
          .map((u) => (
            <div key={u.id} className="flex items-center justify-between gap-2">
              <span className="min-w-0 break-words">{u.name}</span>
              <Button
                type="button"
                size="sm"
                variant={u.assigned ? "outline" : "default"}
                disabled={change.isPending}
                onClick={() => change.mutate(u)}
              >
                {t(u.assigned ? "meetings.remove" : "meetings.add")}
              </Button>
            </div>
          ))}
      </div>
    </section>
  );
}

export function CourseTeam({
  courseId,
  authorId,
  name,
}: {
  courseId: string;
  authorId?: string;
  name: string;
}) {
  const { t } = useTranslation();
  const { data: user } = useCurrentUser();
  const manage = canUpdateCourseByAuthor({
    authorId,
    currentUserId: user?.id,
    permissions: user?.permissions ?? [],
  });
  return (
    <>
      <div data-testid="course-owner" className="flex flex-wrap gap-2 rounded-xl border p-4">
        <strong>{t("meetings.courseOwner")}</strong>
        <bdi>{name}</bdi>
      </div>
      <Faculty courseId={courseId} />
      {manage && <Faculty courseId={courseId} operators />}
    </>
  );
}
