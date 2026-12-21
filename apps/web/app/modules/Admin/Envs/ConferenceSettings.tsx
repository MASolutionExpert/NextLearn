import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ApiClient } from "~/api/api-client";
import { liveKitConfiguredQueryOptions } from "~/api/queries/useLiveKitConfigured";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";

const api = ApiClient.api;
type Draft = Parameters<typeof api.envControllerSaveConference>[0];
const read = async () => (await api.envControllerConferenceSettings()).data.data;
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

export function ConferenceSettings() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const query = useQuery({ queryKey, queryFn: read, enabled: open, gcTime: 0 });
  return (
    <details className="my-4 rounded-xl border p-4" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer font-semibold">{t("conference.title")}</summary>
      {open &&
        (query.data ? (
          <Editor value={query.data} />
        ) : (
          <p role="status">{t(query.isError ? "conference.error" : "conference.loading")}</p>
        ))}
    </details>
  );
}
function Editor({ value }: { value: Awaited<ReturnType<typeof read>> }) {
  const { t } = useTranslation();
  const cache = useQueryClient();
  const { hasCredentials, livekitReady, ...base } = value;
  const [draft, setDraft] = useState<Draft>(base);
  const action = useMutation({
    gcTime: 0,
    retry: false,
    mutationFn: async (test: boolean) => {
      const data = { ...draft, key: draft.key || undefined, secret: draft.secret || undefined };
      if (test) await api.envControllerTestConference(data);
      else {
        await api.envControllerSaveConference(data);
        const fresh = await cache.fetchQuery({ queryKey, queryFn: read, staleTime: 0 });
        setDraft({ ...data, origin: fresh.origin, key: undefined, secret: undefined });
        await cache.invalidateQueries(liveKitConfiguredQueryOptions);
      }
      return test;
    },
  });
  function update(patch: Partial<Draft>) {
    action.reset();
    setDraft({ ...draft, ...patch });
  }
  return (
    <fieldset disabled={action.isPending} className="mt-4 grid min-w-0 gap-4 text-sm">
      <p>{t("conference.help")}</p>
      {(["livekit", "plugnmeet"] as const).map((engine) => (
        <label key={engine} className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={draft[engine]}
            onChange={(e) => update({ [engine]: e.target.checked })}
          />
          {engine === "livekit" ? "LiveKit" : "plugNmeet"} ·{" "}
          {t(
            (engine === "livekit" ? livekitReady : hasCredentials)
              ? "conference.configured"
              : "conference.missing",
          )}
        </label>
      ))}
      <label>
        {t("conference.preferred")}{" "}
        <select
          className="rounded border bg-transparent p-2"
          value={draft.preferred}
          onChange={(e) => update({ preferred: e.target.value as Draft["preferred"] })}
        >
          <option value="livekit">LiveKit</option>
          <option value="plugnmeet">plugNmeet</option>
        </select>
      </label>
      <div className="grid gap-3 lg:grid-cols-3">
        {(["origin", "key", "secret"] as const).map((k) => (
          <label key={k}>
            {t(`conference.${k}`)}
            <Input
              dir="ltr"
              autoComplete="new-password"
              type={k === "origin" ? "url" : "password"}
              placeholder={k === "origin" ? "https://meet.example.org" : ""}
              value={draft[k] ?? ""}
              onChange={(e) => update({ [k]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <p>{t("conference.keep")}</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((k) => (
          <label key={k} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={draft[k]}
              onChange={(e) => update({ [k]: e.target.checked })}
            />
            {t(`conference.${k}`)}
          </label>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => action.mutate(false)}>
          {t("conference.save")}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!draft.origin}
          onClick={() => action.mutate(true)}
        >
          {t("conference.test")}
        </Button>
      </div>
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
  );
}
