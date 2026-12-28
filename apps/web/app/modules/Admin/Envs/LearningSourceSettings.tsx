import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ApiClient } from "~/api/api-client";
import type { UpdateLearningSourceBody, UpdateLearningSourceResponse } from "~/api/generated-api";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";

export function useLearningSources() {
  return useQuery({
    queryKey: ["admin", "learning-sources"],
    queryFn: async () => (await ApiClient.api.envControllerLearningSources()).data.data,
    staleTime: 30000,
    gcTime: 0,
    retry: false,
  });
}

export function LearningSourceSettings({
  provider,
}: {
  provider: UpdateLearningSourceBody["provider"];
}) {
  const { t } = useTranslation();
  const query = useLearningSources();
  const saved = query.data?.[provider];
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [items, setItems] = useState<UpdateLearningSourceResponse["data"]["items"]>();
  const moodle = provider === "moodle";
  async function run(action: UpdateLearningSourceBody["action"], form?: HTMLFormElement) {
    if (busy || (action === "disconnect" && !window.confirm(t("adminEnvsView.sources.confirm"))))
      return;
    setBusy(true);
    setFailed(false);
    setItems(undefined);
    try {
      const fields = form ? new FormData(form) : null;
      const result = await ApiClient.api.envControllerUpdateLearningSource({
        provider,
        action,
        ...(fields
          ? {
              address: String(fields.get("address")),
              identifier: String(fields.get("identifier")),
              secret: String(fields.get("secret")),
            }
          : {}),
      });
      if (form) form.reset();
      if (action !== "refresh") await query.refetch({ throwOnError: true });
      if (action !== "disconnect") setItems(result.data.data.items);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mb-6 min-w-0 space-y-3 border-b border-neutral-200 pb-5 text-sm">
      <h3 className="font-semibold">
        {moodle ? "Moodle Competencies" : "Microsoft Defender for Office 365"}
      </h3>
      <p className="break-words text-neutral-600">
        {moodle ? t("adminEnvsView.sources.moodle") : t("adminEnvsView.sources.defender")}
      </p>
      {query.data && (
        <form
          key={JSON.stringify(saved)}
          onSubmit={(e) => {
            e.preventDefault();
            void run("connect", e.currentTarget);
          }}
        >
          <fieldset disabled={busy} className="grid min-w-0 gap-3 md:grid-cols-2">
            <label className="min-w-0">
              {moodle ? t("adminEnvsView.sources.url") : "Tenant ID"}
              <Input
                name="address"
                dir="ltr"
                type={moodle ? "url" : "text"}
                required
                maxLength={1024}
                defaultValue={saved?.address}
              />
            </label>
            <label className="min-w-0">
              {moodle ? t("adminEnvsView.sources.framework") : "Client ID"}
              <Input
                name="identifier"
                dir="ltr"
                required
                maxLength={1024}
                defaultValue={saved?.identifier}
              />
            </label>
            <label className="min-w-0 md:col-span-2">
              {moodle ? t("adminEnvsView.sources.token") : "Client Secret"}
              <Input
                type="password"
                autoComplete="new-password"
                name="secret"
                dir="ltr"
                required
                maxLength={4096}
              />
            </label>
            <div className="flex flex-wrap gap-2 md:col-span-2">
              <Button size="sm" type="submit">
                {t("adminEnvsView.sources.save")}
              </Button>
              {saved && (
                <>
                  <Button
                    size="sm"
                    type="button"
                    variant="outline"
                    onClick={() => void run("refresh")}
                  >
                    {t("adminEnvsView.sources.read")}
                  </Button>
                  <Button
                    size="sm"
                    type="button"
                    variant="outline"
                    onClick={() => void run("disconnect")}
                  >
                    {t("adminEnvsView.sources.remove")}
                  </Button>
                </>
              )}
            </div>
          </fieldset>
        </form>
      )}
      {(failed || query.isError) && <p role="alert">{t("adminEnvsView.sources.error")}</p>}
      {items && (
        <div role="status">
          <p>
            {items.length ? t("adminEnvsView.sources.preview") : t("adminEnvsView.sources.empty")}
          </p>
          <ul className="max-h-56 divide-y overflow-auto">
            {items.map(({ title, detail }, index) => (
              <li
                className="flex flex-wrap justify-between gap-2 py-2 [overflow-wrap:anywhere]"
                key={index}
              >
                <bdi>{title}</bdi>
                <bdi>{detail}</bdi>
              </li>
            ))}
          </ul>
        </div>
      )}
      <h3 className="pt-3 font-semibold">{t("adminEnvsView.sources.custom")}</h3>
    </div>
  );
}
