import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ApiClient } from "~/api/api-client";
import { Button } from "~/components/ui/button";

export function ConferenceFiles({ training, session }: { training: string; session: string }) {
  const { t } = useTranslation();
  const action = useMutation({
    gcTime: 0,
    retry: false,
    mutationFn: async (input: { kind: "artifact" | "recording"; offset: number; id?: string }) => {
      const result = (
        await ApiClient.api.liveTrainingSessionsControllerConferenceFiles(training, session, input)
      ).data.data;
      if (result.url) window.location.assign(result.url);
      return result.files;
    },
  });
  const { kind, offset = 0 } = action.variables ?? {};
  return (
    <fieldset disabled={action.isPending} className="mb-3 grid min-w-0 gap-2 text-sm">
      <legend>{t("meetings.resources")}</legend>
      <div className="flex flex-wrap gap-2">
        {(["artifact", "recording"] as const).map((k) => (
          <Button
            variant="outline"
            type="button"
            key={k}
            onClick={() => action.mutate({ kind: k, offset: 0 })}
          >
            {t(`conference.${k}`)}
          </Button>
        ))}
      </div>
      <p role="status">
        {action.isPending
          ? t("conference.loading")
          : action.isError
            ? t("conference.error")
            : action.data?.length === 0 && !action.variables?.id
              ? t("conference.empty")
              : null}
      </p>
      {kind &&
        action.data?.map((f) => (
          <button
            type="button"
            key={f.id}
            className="truncate text-start underline"
            onClick={() => action.mutate({ kind, offset, id: f.id })}
          >
            {t("conference.download")} ·{" "}
            <bdi>
              {f.type} {f.id}
            </bdi>
          </button>
        ))}
      {kind && offset > 0 && (
        <button type="button" onClick={() => action.mutate({ kind, offset: offset - 50 })}>
          {t("conference.previous")}
        </button>
      )}
      {kind && action.data?.length === 50 && (
        <button type="button" onClick={() => action.mutate({ kind, offset: offset + 50 })}>
          {t("conference.next")}
        </button>
      )}
    </fieldset>
  );
}
