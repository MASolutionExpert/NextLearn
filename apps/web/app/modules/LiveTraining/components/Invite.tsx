import { useQuery, useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { PERMISSIONS } from "@repo/shared";
import { useCurrentUser } from "~/api/queries/useCurrentUser";
import { ApiClient } from "~/api/api-client";
import { Button } from "~/components/ui/button";
import { useState } from "react";
export function Invite({
  id,
  author,
  editable,
  standalone,
}: {
  id: string;
  author: string;
  editable: boolean;
  standalone: boolean;
}) {
  const { data: u } = useCurrentUser();
  const { t } = useTranslation();
  const [copied, set] = useState(false);
  const allowed =
    !!u &&
    (u.permissions.includes(PERMISSIONS.LIVE_TRAINING_UPDATE) ||
      (u.id === author && u.permissions.includes(PERMISSIONS.LIVE_TRAINING_UPDATE_OWN)));
  const request = async (action: string) =>
    (
      await ApiClient.request<{ data: { token: string | null; webinar: boolean | null } }>({
        path: "/api/meetings/" + id + "/invite",
        method: "POST",
        body: { action },
        format: "json",
      })
    ).data.data;
  const link = useQuery({
    queryKey: ["guest-link", id, u?.id],
    enabled: allowed,
    gcTime: 0,
    queryFn: () => request("read"),
    retry: false,
  });
  const change = useMutation({
    mutationFn: request,
    onSuccess: async () => {
      set(false);
      await link.refetch();
    },
  });
  if (!allowed) return null;
  const url = link.data?.token ? window.location.origin + "/guest#" + link.data.token : "";
  return (
    <section className="mb-4 grid gap-2 rounded-xl border bg-white p-4">
      {editable && link.data && (
        <label className="flex flex-wrap items-center justify-between gap-2 text-sm">
          {t("meetings.mode")}
          <select
            className="rounded border p-2"
            value={
              link.data.webinar === null ? "default" : link.data.webinar ? "webinar" : "interactive"
            }
            disabled={change.isPending}
            onChange={(e) => change.mutate(e.target.value)}
          >
            <option value="default" disabled>
              {t("meetings.default")}
            </option>
            <option value="interactive">{t("meetings.interactive")}</option>
            <option value="webinar">{t("meetings.webinar")}</option>
          </select>
        </label>
      )}
      {!editable && link.data && (
        <p>
          {t("meetings.mode")} ·{" "}
          {t(
            link.data.webinar === null
              ? "meetings.default"
              : link.data.webinar
                ? "meetings.webinar"
                : "meetings.interactive",
          )}
        </p>
      )}
      {standalone ? (
        <>
          <h3 className="font-semibold">{t("meetings.invite")}</h3>
          <p className="text-sm">{t("meetings.hint")}</p>
          {url && (
            <input
              dir="ltr"
              readOnly
              value={url}
              onFocus={(e) => e.target.select()}
              aria-label={t("meetings.invite")}
              className="w-full min-w-0 rounded border p-2"
            />
          )}
          <div className="flex flex-wrap gap-2">
            {url && (
              <Button
                type="button"
                onClick={() =>
                  void navigator.clipboard
                    .writeText(url)
                    .then(() => set(true))
                    .catch(() => set(false))
                }
              >
                {t(copied ? "meetings.copied" : "meetings.copy")}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              disabled={!link.isSuccess || change.isPending}
              onClick={() => change.mutate(url ? "disable" : "enable")}
            >
              {t(url ? "meetings.revoke" : "meetings.enable")}
            </Button>
          </div>
        </>
      ) : (
        <p className="text-sm text-neutral-600">{t("meetings.noGuest")}</p>
      )}
      {(change.isError || link.isError) && <p role="alert">{t("classroom.error")}</p>}
    </section>
  );
}
