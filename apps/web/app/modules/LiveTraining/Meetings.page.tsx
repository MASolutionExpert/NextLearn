import { useSearchParams } from "@remix-run/react";
import { useState } from "react";
import { Link, Navigate } from "@remix-run/react";
import { useTranslation } from "react-i18next";
import { PERMISSIONS } from "@repo/shared";
import { useGlobalSettings } from "~/api/queries/useGlobalSettings";
import { usePermissions } from "~/hooks/usePermissions";
import { PageWrapper } from "~/components/PageWrapper";
import { Button } from "~/components/ui/button";
import { useLanguageStore } from "~/modules/Dashboard/Settings/Language/LanguageStore";
import { useLiveTrainings } from "~/api/queries/live-training/useLiveTrainings";
import { CalendarCreateLiveTrainingDialog } from "~/modules/Calendar/components/CalendarCreateLiveTrainingDialog";
export default function Meetings() {
  const { t } = useTranslation();
  const language = useLanguageStore((s) => s.language);
  const { data: settings } = useGlobalSettings();
  const { hasAccess } = usePermissions({ required: PERMISSIONS.LIVE_TRAINING_CREATE });
  const [open, setOpen] = useState(false);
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
  const page = /^[1-9]\d{0,4}$/.test(params.get("page") ?? "") ? Number(params.get("page")) : 1;
  const setPage = (p: number) => updateQuery("page", p > 1 ? String(p) : "");
  const q = params.get("q") ?? "";
  const setQ = (value: string) => updateQuery("q", value);
  const { data, isLoading, isError } = useLiveTrainings({
    page,
    language,
    enabled: !!settings?.liveTrainingEnabled,
  });
  if (settings && !settings.liveTrainingEnabled) return <Navigate to="/" replace />;
  const rows = data?.filter((x) =>
    x.title.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase()),
  );
  return (
    <PageWrapper breadcrumbs={[{ title: t("meetings.title"), href: "/meetings" }]}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold">{t("meetings.title")}</h1>
          {hasAccess && <Button onClick={() => setOpen(true)}>{t("meetings.create")}</Button>}
        </div>
        <input
          className="w-full rounded-lg border p-3"
          type="search"
          aria-label={t("meetings.search")}
          placeholder={t("meetings.search")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {isLoading ? (
          "…"
        ) : isError ? (
          <p role="alert">{t("classroom.error")}</p>
        ) : !rows?.length ? (
          <p>{t("meetings.empty")}</p>
        ) : (
          <div className="divide-y rounded-xl border bg-white">
            {rows.map((x) => (
              <Link
                className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-neutral-50"
                key={x.id}
                to={"/live-training/" + x.id}
              >
                <span className="grid min-w-0 flex-1 basis-52 gap-1">
                  <strong className="break-words text-primary-800">{x.title}</strong>
                  <span className="text-sm text-neutral-600">
                    {new Date(x.startsAt).toLocaleString(language)} ·{" "}
                    {t("liveTrainingView.deliveryType." + x.deliveryType)} ·{" "}
                    {t(x.linkedCourseIds.length ? "meetings.course" : "meetings.independent")}
                  </span>
                </span>
                <span className="rounded-full bg-primary-50 px-3 py-1 text-sm">
                  {t("liveTrainingView.status." + x.status)}
                </span>
              </Link>
            ))}
          </div>
        )}
        {(page > 1 || data?.length === 50) && (
          <div className="flex gap-2">
            <Button disabled={page === 1} onClick={() => setPage(page - 1)}>
              {t("meetings.prev")}
            </Button>
            <Button disabled={data?.length !== 50} onClick={() => setPage(page + 1)}>
              {t("meetings.next")}
            </Button>
          </div>
        )}
        {hasAccess && (
          <CalendarCreateLiveTrainingDialog
            open={open}
            onOpenChange={setOpen}
            selectedRange={null}
            timezone={Intl.DateTimeFormat().resolvedOptions().timeZone}
            canCreateLiveTraining
          />
        )}
      </div>
    </PageWrapper>
  );
}
