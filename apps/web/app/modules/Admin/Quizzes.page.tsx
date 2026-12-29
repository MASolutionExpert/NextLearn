import { useSearchParams } from "@remix-run/react";
import { OptionPicker } from "~/components/OptionPicker/OptionPicker";
import { PERMISSIONS } from "@repo/shared";
import { usePermissions } from "~/hooks/usePermissions";
import { Link, useNavigate } from "@remix-run/react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ApiClient } from "~/api/api-client";
import { useCurrentUserSessionSuspense } from "~/api/queries/useCurrentUserSessionSuspense";
import { PageHeader } from "~/components/PageHeader/PageHeader";
import { PageWrapper } from "~/components/PageWrapper";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";

type Titles = Record<string, string>;
type Entry = {
  courseId: string;
  course: Titles;
  chapterId: string;
  chapter: Titles;
  lessonId: string | null;
  lesson: Titles | null;
  language: string;
};
type Draft = Omit<Entry, "lesson" | "lessonId"> & { id: string; title: string };
const editor = (row: Entry) =>
  `/admin/beta-courses/${row.courseId}?tab=Curriculum&language=${row.language}&lessonId=${row.lessonId}`;
const endpoint = "/api/lesson/quizzes";

export default function Quizzes() {
  const { t, i18n } = useTranslation();
  const { data: actor } = useCurrentUserSessionSuspense();
  const [params, updateParams] = useSearchParams();
  const updateQuery = (key: string, value: string) =>
    updateParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  const search = params.get("q") ?? "";
  const setSearch = (value: string) => updateQuery("q", value);
  const { hasAccess: canViewResults } = usePermissions({
    required: [PERMISSIONS.COURSE_STATISTICS],
  });
  const title = t("quizLibrary.title");
  const catalog = useQuery({
    queryKey: ["quizCatalog", actor?.id],
    gcTime: 0,
    queryFn: async () =>
      (await ApiClient.instance.get<{ data: Entry[] }>(endpoint + "/catalog")).data.data,
  });
  const label = (titles: Titles | null, language: string) =>
    titles?.[i18n.language] || titles?.[language] || Object.values(titles ?? {})[0] || "";
  const rows = (catalog.data ?? []).map((row) => ({
    ...row,
    courseName: label(row.course, row.language),
    chapterName: label(row.chapter, row.language),
    lessonName: label(row.lesson, row.language),
  }));
  const navigate = useNavigate();
  const [source, setSource] = useState<string | null>(null);
  const [destination, setDestination] = useState("");
  const drafts = useQuery({
    queryKey: ["quizDrafts", actor?.id],
    gcTime: 0,
    queryFn: async () =>
      (await ApiClient.instance.get<{ data: Draft[] }>(endpoint + "/drafts")).data.data,
  });
  const language = source ? rows.find((r) => r.lessonId === source)?.language : null;
  const targets = Array.from(
    new Map(
      rows
        .filter((r) => r.language === language)
        .map((r) => [
          r.chapterId,
          { id: r.chapterId, label: r.courseName + " / " + r.chapterName },
        ]),
    ).values(),
  );
  const action = useMutation({
    mutationFn: async (
      input:
        | { kind: "copy"; id: string; chapterId: string }
        | { kind: "publish" | "delete"; draft: Draft },
    ) => {
      if (input.kind === "copy") {
        await ApiClient.instance.post(endpoint + "/" + input.id + "/copy", {
          chapterId: input.chapterId,
        });
        return;
      }
      const path = endpoint + "/drafts/" + input.draft.id;
      if (input.kind === "delete") {
        await ApiClient.instance.delete(path);
        return;
      }
      const response = await ApiClient.instance.post<{ data: { lessonId: string } }>(
        path + "/publish",
      );
      return editor({ ...input.draft, lessonId: response.data.data.lessonId, lesson: null });
    },
    onSuccess: async (href) => {
      setSource(null);
      setDestination("");
      await drafts.refetch();
      if (href) {
        await catalog.refetch();
        navigate(href);
      }
    },
  });
  const visible = rows.filter(
    (row) =>
      row.lessonId &&
      [row.courseName, row.chapterName, row.lessonName]
        .join(" ")
        .toLocaleLowerCase()
        .includes(search.trim().toLocaleLowerCase()),
  );
  return (
    <PageWrapper breadcrumbs={[{ title, href: "/admin/quizzes" }]}>
      <div className="flex flex-col gap-6">
        <PageHeader title={title} />
        {action.isError && <p role="alert">{t("quizLibrary.error")}</p>}
        {action.isSuccess && action.variables.kind === "copy" && (
          <p role="status">{t("quizLibrary.saved")}</p>
        )}
        {drafts.isError ? (
          <Button onClick={() => drafts.refetch()}>{t("quizLibrary.retry")}</Button>
        ) : drafts.data?.length ? (
          <section className="flex flex-col gap-3">
            <h2 className="font-semibold">{t("quizLibrary.drafts")}</h2>
            <ul className="divide-y rounded-xl border bg-white">
              {drafts.data.map((draft) => (
                <li
                  key={draft.id}
                  className="flex flex-wrap items-center justify-between gap-4 p-4"
                >
                  <div>
                    <h3>
                      <bdi>{draft.title}</bdi>
                    </h3>
                    <bdi>{label(draft.course, draft.language)}</bdi> /{" "}
                    <bdi>{label(draft.chapter, draft.language)}</bdi>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      disabled={action.isPending}
                      onClick={() => {
                        if (window.confirm(t("quizLibrary.publish") + " — " + draft.title))
                          action.mutate({ kind: "publish", draft });
                      }}
                    >
                      {t("quizLibrary.open")}
                    </Button>
                    <Button
                      variant="outline"
                      disabled={action.isPending}
                      onClick={() => {
                        if (window.confirm(t("quizLibrary.confirm")))
                          action.mutate({ kind: "delete", draft });
                      }}
                    >
                      {t("quizLibrary.delete")}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <Input
          type="search"
          className="max-w-md"
          placeholder={t("quizLibrary.search")}
          aria-label={t("quizLibrary.search")}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        {catalog.isLoading ? (
          <p role="status">{t("quizLibrary.loading")}</p>
        ) : catalog.isError ? (
          <Button onClick={() => catalog.refetch()}>{t("quizLibrary.retry")}</Button>
        ) : !visible.length ? (
          <p>{t("quizLibrary.empty")}</p>
        ) : (
          <ul className="divide-y rounded-xl border bg-white">
            {visible.map((row) => (
              <li
                key={row.lessonId}
                className="flex flex-wrap items-center justify-between gap-4 p-4"
              >
                <div className="min-w-0 break-words">
                  <h3 className="font-semibold">
                    <bdi>{row.lessonName}</bdi>
                  </h3>
                  <p className="text-sm text-neutral-700">
                    {t("quizLibrary.course")} <bdi>{row.courseName}</bdi> ·{" "}
                    {t("quizLibrary.chapter")} <bdi>{row.chapterName}</bdi>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    disabled={action.isPending}
                    aria-expanded={source === row.lessonId}
                    onClick={() => {
                      action.reset();
                      setSource(source === row.lessonId ? null : row.lessonId);
                      setDestination("");
                    }}
                  >
                    {t("quizLibrary.copy")}
                  </Button>
                  {canViewResults && (
                    <Button asChild>
                      <Link
                        to={
                          "/course/" +
                          row.courseId +
                          "?tab=statistics&quizId=" +
                          row.lessonId +
                          "&language=" +
                          row.language
                        }
                      >
                        {t("gradebook.results")}
                      </Link>
                    </Button>
                  )}
                  <Button asChild variant="outline">
                    <Link to={editor(row)}>{t("quizLibrary.edit")}</Link>
                  </Button>
                </div>
                {source && source === row.lessonId && (
                  <div className="flex w-full flex-wrap items-end gap-3">
                    {targets.length ? (
                      <>
                        <OptionPicker
                          className="min-w-0 max-w-full"
                          label={t("quizLibrary.destination")}
                          placeholder={t("quizLibrary.destination")}
                          options={targets}
                          selectedIds={destination ? [destination] : []}
                          onToggle={(option) => setDestination(option.id)}
                        />
                        <Button
                          disabled={!destination || action.isPending}
                          onClick={() =>
                            action.mutate({ kind: "copy", id: source, chapterId: destination })
                          }
                        >
                          {t("quizLibrary.copy")}
                        </Button>
                      </>
                    ) : (
                      <p>{t("quizLibrary.noTargets")}</p>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </PageWrapper>
  );
}
