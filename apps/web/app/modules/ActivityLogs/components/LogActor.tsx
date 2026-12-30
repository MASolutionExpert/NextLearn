import { useTranslation } from "react-i18next";
import { getPrimarySystemRoleLabel } from "~/utils/getSystemRoleLabel";
import type { ActivityLogItem } from "../activityLogs.utils";
export function LogActor({ item }: { item: ActivityLogItem }) {
  const { t } = useTranslation();
  const client = (item.metadata as { client?: { ip?: string; device?: string } } | null)?.client;
  return (
    <span className="inline-flex min-w-0 flex-col gap-1 text-start" data-testid="log-actor">
      <bdi dir="ltr" className="whitespace-nowrap font-medium tabular-nums">
        {item.actorNationalId || "—"}
      </bdi>
      <span className="text-xs text-neutral-600 [overflow-wrap:anywhere]">
        {item.actorRole
          .split(",")
          .map((r) => getPrimarySystemRoleLabel([r.trim()], t) || r.trim())
          .join(" · ")}
      </span>
      <span className="text-xs text-neutral-700 [overflow-wrap:anywhere]" data-testid="log-client">
        <bdi dir="ltr">IP {client?.ip || "—"}</bdi>
        <br />
        {t("activityLogsView.table.device")} <bdi dir="ltr">{client?.device || "—"}</bdi>
      </span>
    </span>
  );
}
