import type { ReactNode } from "react";
import { Switch } from "~/components/ui/switch";
import { Label } from "~/components/ui/label";
import { Eye, EyeOff } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ApiClient } from "~/api/api-client";
import { liveKitConfiguredQueryOptions } from "~/api/queries/useLiveKitConfigured";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";

const api = ApiClient.api;
const fields = [
  "bbbUrl",
  "bbbSecret",
  "adobeUrl",
  "adobeLogin",
  "adobePassword",
  "adobeAccount",
  "adobeFolder",
] as const;
type Engine = "livekit" | "plugnmeet" | "bbb" | "adobe";
type Draft = Omit<Parameters<typeof api.envControllerSaveConference>[0], "preferred"> & {
  preferred: Engine;
  bbb?: boolean;
  adobe?: boolean;
  adobeMappings?: string;
  adobeShutdown?: boolean;
} & Partial<Record<(typeof fields)[number], string>>;
const read = async () => {
  const result = (await api.envControllerConferenceSettings()).data.data;
  return result as Omit<typeof result, "preferred"> &
    Draft & { bbbStored: boolean; adobeStored: boolean };
};
const queryKey = ["admin", "conference"];
const features = [
  "webinar",
  "waiting",
  "polls",
  "chat",
  "files",
  "recording",
  "whiteboard",
  "notes",
  "breakouts",
  "media",
  "broadcast",
  "ingress",
  "insights",
  "sip",
  "externalLink",
  "background",
  "raiseHand",
] as const;

export function useConferenceSettings() {
  return useQuery({ queryKey, queryFn: read, staleTime: 30000, gcTime: 0 });
}
type Props = { children: ReactNode; saveLiveKit: () => Promise<void>; onClose: () => void };
export function ConferenceSettings(props: Props) {
  const { t } = useTranslation();
  const query = useConferenceSettings();
  if (!query.data)
    return <p role="status">{t(query.isError ? "conference.error" : "conference.loading")}</p>;
  return <Editor {...props} value={query.data} />;
}
function Editor({
  value,
  children,
  saveLiveKit,
  onClose,
}: Props & { value: Awaited<ReturnType<typeof read>> }) {
  const [shown, show] = useState<Record<string, boolean>>({});
  const { t } = useTranslation();
  const cache = useQueryClient();
  const { hasCredentials, livekitReady, bbbStored, adobeStored, ...base } = value;
  const [draft, setDraft] = useState<Draft>(base);
  const send = (data: Draft, test: boolean) =>
    ApiClient.request({
      path: "/api/env/conference/" + (test ? "test" : "settings"),
      method: "POST",
      body: data,
      format: "json",
    });
  const action = useMutation({
    gcTime: 0,
    retry: false,
    mutationFn: async (test: false | Engine) => {
      const data = {
        ...draft,
        bbbSecret: draft.bbbSecret || undefined,
        adobePassword: draft.adobePassword || undefined,
        key: draft.key || undefined,
        secret: draft.secret || undefined,
      };
      if (test) await send({ ...data, preferred: test }, true);
      else {
        await saveLiveKit();
        await send(data, false);
        const fresh = await cache.fetchQuery({ queryKey, queryFn: read, staleTime: 0 });
        setDraft({
          ...data,
          bbbSecret: undefined,
          adobePassword: undefined,
          origin: fresh.origin,
          key: undefined,
          secret: undefined,
        });
        await cache.invalidateQueries(liveKitConfiguredQueryOptions);
      }
      return test;
    },
  });
  function update(patch: Partial<Draft>) {
    action.reset();
    const next = { ...draft, ...patch };
    if (!next[next.preferred])
      next.preferred =
        (["livekit", "plugnmeet", "bbb", "adobe"] as const).find((k) => next[k]) ?? "livekit";
    setDraft(next);
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!action.isPending) action.mutate(false);
      }}
    >
      <fieldset disabled={action.isPending} className="grid min-w-0 gap-4">
        {(["livekit", "plugnmeet"] as const).map((engine) => {
          const name = engine === "livekit" ? "LiveKit" : "plugNmeet";
          const ready = engine === "livekit" ? livekitReady : hasCredentials;
          return (
            <section
              key={engine}
              className="min-w-0 rounded-lg border border-neutral-200 p-4 md:p-5"
            >
              <header className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h3 className="body-base-md text-neutral-950">
                    <bdi>{name}</bdi>
                  </h3>
                  <p className="body-sm mt-1 text-neutral-600">
                    {t(ready ? "conference.configured" : "conference.missing")}
                  </p>
                </div>
                <Switch
                  dir="ltr"
                  aria-label={name}
                  checked={draft[engine]}
                  onCheckedChange={(enabled) =>
                    update({
                      [engine]: enabled,
                      preferred:
                        enabled && !draft[engine === "livekit" ? "plugnmeet" : "livekit"]
                          ? engine
                          : draft.preferred,
                    })
                  }
                />
              </header>
              {engine === "livekit" ? (
                children
              ) : (
                <>
                  <div className="grid gap-6 md:grid-cols-2">
                    {(["origin", "key", "secret"] as const).map((k) => (
                      <div key={k} className="min-w-0">
                        <Label
                          htmlFor={"pnm-" + k}
                          className="body-sm-md mb-2 block text-neutral-950"
                        >
                          {t(`conference.${k}`)}
                        </Label>
                        <div className="relative">
                          <Input
                            className="pr-12 text-left"
                            id={"pnm-" + k}
                            dir="ltr"
                            autoComplete="new-password"
                            type={k === "origin" ? "url" : shown[k] ? "text" : "password"}
                            placeholder={k === "origin" ? "https://meet.example.org" : ""}
                            value={draft[k] ?? ""}
                            onChange={(event) => update({ [k]: event.target.value })}
                          />
                          {k !== "origin" && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="absolute right-1 top-1/2 -translate-y-1/2 text-neutral-600"
                              aria-label={t(
                                shown[k]
                                  ? "adminEnvsView.overview.hide"
                                  : "adminEnvsView.overview.show",
                              )}
                              aria-pressed={!!shown[k]}
                              onClick={() => show({ ...shown, [k]: !shown[k] })}
                            >
                              {shown[k] ? (
                                <EyeOff className="size-4" />
                              ) : (
                                <Eye className="size-4" />
                              )}
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="body-sm my-4 text-neutral-600">{t("conference.keep")}</p>
                  <div className="grid gap-x-6 border-t border-neutral-200 md:grid-cols-2">
                    {features.map((k) => (
                      <div
                        key={k}
                        className="flex items-center justify-between gap-3 border-b border-neutral-100 py-3"
                      >
                        <Label htmlFor={"pnm-" + k}>{t(`conference.${k}`)}</Label>
                        <Switch
                          size="sm"
                          dir="ltr"
                          id={"pnm-" + k}
                          checked={draft[k]}
                          onCheckedChange={(enabled) => update({ [k]: enabled })}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 flex justify-end">
                    <Button
                      size="sm"
                      type="button"
                      variant="outline"
                      disabled={!draft.origin}
                      onClick={() => action.mutate("plugnmeet")}
                    >
                      {t("conference.test")}
                    </Button>
                  </div>
                </>
              )}
            </section>
          );
        })}
        {(["bbb", "adobe"] as const).map((provider) => (
          <details open key={provider} className="rounded-xl border p-4">
            <summary className="cursor-pointer font-semibold">
              {provider === "bbb" ? "BigBlueButton (BBB)" : "Adobe Connect"}{" "}
              {(provider === "bbb" ? bbbStored : adobeStored) ? " · " + t("meetings.saved") : ""}
            </summary>
            <div className="my-3 flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2">
                <Switch
                  checked={!!draft[provider]}
                  onCheckedChange={(enabled) =>
                    update({ [provider]: enabled, ...(enabled ? { preferred: provider } : {}) })
                  }
                />
                {t("meetings.enableEngine")}
              </label>
              <Button
                type="button"
                variant="outline"
                disabled={!draft[provider === "bbb" ? "bbbUrl" : "adobeUrl"]}
                onClick={() => action.mutate(provider)}
              >
                {t("conference.test")}
              </Button>
            </div>
            {action.variables === provider && (
              <p role="status">
                {t(
                  action.isPending
                    ? "conference.loading"
                    : action.isError
                      ? "conference.error"
                      : "conference.connected",
                )}
              </p>
            )}
            <p className="my-3 text-sm text-neutral-600">
              {t(provider === "bbb" ? "meetings.bbbInfo" : "meetings.adobeInfo")}
            </p>
            {provider === "adobe" && (
              <div className="mb-3 grid gap-2 text-sm">
                <label>
                  {t("meetings.mapping")}
                  <textarea
                    dir="ltr"
                    value={draft.adobeMappings ?? ""}
                    onChange={(e) => update({ adobeMappings: e.target.value })}
                    className="mt-1 block w-full rounded border p-2"
                  />
                </label>
                <label className="flex items-center gap-2">
                  <Switch
                    checked={!!draft.adobeShutdown}
                    onCheckedChange={(adobeShutdown) => update({ adobeShutdown })}
                  />
                  {t("meetings.shutdown")}
                </label>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              {fields
                .filter((k) => k.startsWith(provider))
                .map((k) => {
                  const secret = k === "adobePassword" || k === "bbbSecret";
                  return (
                    <label key={k} className="grid min-w-0 gap-1 text-sm">
                      {t("meetings." + k)}
                      <Input
                        dir="ltr"
                        autoComplete={secret ? "new-password" : "off"}
                        type={secret ? "password" : k.endsWith("Url") ? "url" : "text"}
                        placeholder={
                          k === "bbbUrl"
                            ? "https://bbb.example.org/bigbluebutton/api/"
                            : k === "adobeUrl"
                              ? "https://connect.example.org"
                              : secret && (provider === "bbb" ? bbbStored : adobeStored)
                                ? "••••••"
                                : ""
                        }
                        value={draft[k] ?? ""}
                        onChange={(e) => update({ [k]: e.target.value })}
                      />
                    </label>
                  );
                })}
            </div>
          </details>
        ))}
        {(draft.livekit || draft.plugnmeet || draft.bbb || draft.adobe) && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="engine-default">{t("conference.preferred")}</Label>
            <select
              id="engine-default"
              className="h-10 rounded-md border border-neutral-300 bg-white px-3 text-sm"
              value={draft.preferred}
              onChange={(e) => update({ preferred: e.target.value as Draft["preferred"] })}
            >
              {(["livekit", "plugnmeet", "bbb", "adobe"] as const).map((key) => (
                <option key={key} value={key} disabled={!draft[key]}>
                  {
                    {
                      livekit: "LiveKit",
                      plugnmeet: "plugNmeet",
                      bbb: "BigBlueButton",
                      adobe: "Adobe Connect",
                    }[key]
                  }
                </option>
              ))}
            </select>
          </div>
        )}
        <footer className="flex flex-wrap justify-end gap-2 border-t border-neutral-200 pt-3">
          <Button size="sm" type="button" variant="outline" onClick={onClose}>
            {t("adminEnvsView.overview.cancel")}
          </Button>
          <Button size="sm" type="submit">
            {t("adminEnvsView.overview.saveChanges")}
          </Button>
        </footer>
        <p role="status">
          {action.isPending
            ? t("conference.loading")
            : action.isError
              ? t("conference.error")
              : action.isSuccess
                ? t(action.data ? "conference.connected" : "conference.saved")
                : null}
        </p>
      </fieldset>
    </form>
  );
}
