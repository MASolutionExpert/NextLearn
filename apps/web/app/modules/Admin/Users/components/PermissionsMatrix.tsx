import { Check, ChevronDown, Minus } from "lucide-react";
import { Fragment, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { Badge } from "~/components/ui/badge";
import {
  buildPermissionMatrix,
  type PermissionMatrixRole,
} from "~/modules/Admin/Users/utils/permissionsMatrix";

import type { PermissionKey } from "@repo/shared";

type PermissionsMatrixProps = {
  control?: (key: PermissionKey, description: string) => React.ReactNode;
  roles: PermissionMatrixRole[];
  permissionsOrder: PermissionKey[];
  title?: string;
  emptyMessage?: string;
  formatPermissionDescription?: (permission: PermissionKey) => string;
  formatGroupLabel?: (group: string) => string;
};

export const PermissionsMatrix = ({
  control,
  roles,
  permissionsOrder,
  title,
  emptyMessage,
  formatPermissionDescription,
  formatGroupLabel,
}: PermissionsMatrixProps) => {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const { t } = useTranslation();

  const rows = useMemo(
    () => buildPermissionMatrix({ roles, permissionsOrder }),
    [permissionsOrder, roles],
  );
  const groupedRows = useMemo(() => {
    const byGroup = rows.reduce<Record<string, typeof rows>>((acc, row) => {
      const [group = "other"] = row.permission.split(".");
      if (!acc[group]) acc[group] = [];
      acc[group].push(row);
      return acc;
    }, {});

    return Object.entries(byGroup).map(([group, items]) => ({ group, items }));
  }, [rows]);

  const getPermissionDescription = (permission: PermissionKey) => {
    if (formatPermissionDescription) return formatPermissionDescription(permission);

    const translationKey = `adminUsersView.permissionsMatrix.descriptions.${permission.replaceAll(".", "_")}`;

    return t(translationKey);
  };

  const getGroupLabel = (group: string) => {
    if (formatGroupLabel) return formatGroupLabel(group);

    return t(`adminUsersView.permissionsMatrix.resources.${group}`);
  };

  if (!roles.length) {
    return (
      <div className="rounded-lg border border-dashed p-4 text-sm text-neutral-600">
        {emptyMessage ?? t("adminUsersView.permissionsMatrix.empty")}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {title && <h3 className="h5 text-neutral-950">{title}</h3>}
      <div className="max-h-[70vh] overflow-auto rounded-lg border">
        <table className="w-full caption-bottom bg-background text-sm">
          <thead className="[&_tr]:border-b">
            <tr className="border-b">
              <th className="sticky top-0 z-30 h-12 min-w-44 sm:min-w-80 bg-background px-4 text-start align-middle font-medium text-muted-foreground">
                {t("adminUsersView.permissionsMatrix.permission")}
              </th>
              {roles.map((role) => (
                <th
                  key={role.slug}
                  className="sticky top-0 z-30 h-12 min-w-fit px-4 bg-background text-start align-middle font-medium text-muted-foreground"
                >
                  <Badge className="grid place-items-center whitespace-nowrap" variant="secondary">
                    {role.label}
                  </Badge>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="[&_tr:last-child]:border-0">
            {groupedRows.map((group, index) => {
              const open = !!control || (expanded[group.group] ?? index === 0);
              return (
                <Fragment key={group.group}>
                  <tr className="border-b bg-neutral-300/90 transition-colors hover:bg-neutral-300/90">
                    <td
                      colSpan={roles.length + 1}
                      className="border-y border-neutral-400 p-4 py-2 align-middle text-xs font-semibold uppercase tracking-wide text-neutral-800"
                    >
                      {control ? (
                        getGroupLabel(group.group)
                      ) : (
                        <button
                          type="button"
                          className="flex w-full items-center gap-2 text-start"
                          data-permission-group={group.group}
                          aria-expanded={open}
                          onClick={() => setExpanded((prev) => ({ ...prev, [group.group]: !open }))}
                        >
                          <ChevronDown
                            aria-hidden
                            className={open ? "size-4" : "size-4 -rotate-90 rtl:rotate-90"}
                          />
                          {getGroupLabel(group.group)} ({group.items.length})
                        </button>
                      )}
                    </td>
                  </tr>
                  {open &&
                    group.items.map((row) => (
                      <tr
                        key={row.permission}
                        className="border-b bg-background transition-colors hover:bg-neutral-50/60"
                      >
                        <td className="p-4 align-middle font-medium text-neutral-800">
                          <p className="text-sm font-normal text-neutral-700">
                            {getPermissionDescription(row.permission)}
                          </p>
                        </td>
                        {roles.map((role) => {
                          const granted = row.grants[role.slug];
                          return (
                            <td
                              key={`${row.permission}-${role.slug}`}
                              className="p-4 text-center align-middle"
                            >
                              {control?.(
                                row.permission,
                                getPermissionDescription(row.permission),
                              ) ??
                                (granted ? (
                                  <Check className="mx-auto size-4 text-primary-700" />
                                ) : (
                                  <Minus className="mx-auto size-4 text-neutral-500" />
                                ))}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
