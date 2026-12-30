import { useTranslation } from "react-i18next";
import { getPrimarySystemRoleLabel } from "~/utils/getSystemRoleLabel";
import type { ActivityLogItem } from "../activityLogs.utils";
export function LogActor({ item }: { item: ActivityLogItem }) {
  const { t } = useTranslation();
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
    </span>
  );
}
