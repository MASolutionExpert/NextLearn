import { PERMISSIONS, type PermissionKey } from "@repo/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ApiClient } from "~/api/api-client";
import { Button } from "~/components/ui/button";
import { getPrimarySystemRoleLabel } from "~/utils/getSystemRoleLabel";

import { PermissionsMatrix } from "./PermissionsMatrix";

const matrixKey = ["users", "permission-matrix"] as const;
const order = Object.values(PERMISSIONS);
const known = (values: string[]) => order.filter((key) => values.includes(key));

export function useMatrix(enabled = true) {
  return useQuery({
    enabled,
    queryKey: matrixKey,
    queryFn: async () => (await ApiClient.api.userControllerGetPermissionMatrix()).data.data,
  });
}

export function RoleEditor() {
  const { t } = useTranslation();
  const cache = useQueryClient();
  const matrix = useMatrix();
  const [slug, choose] = useState("");
  const [draft, setDraft] = useState<PermissionKey[] | null>(null);
  const save = useMutation({
    mutationFn: async (reset: boolean) =>
      (
        await ApiClient.api.userControllerUpdatePermissionMatrix({
          slug,
          selected: reset ? [] : (draft ?? []),
          reset,
        })
      ).data.data,
    onSuccess: (data) => {
      cache.setQueryData(matrixKey, data);
      setDraft(null);
    },
  });
  const label = (key: string) => t("adminUsersView.permissionsMatrix." + key);
  if (matrix.isError) return <p role="alert">{t("common.toast.somethingWentWrong")}</p>;
  if (!matrix.data) return <p>{t("common.button.loading")}</p>;
  const roles = matrix.data.map((row) => ({
    ...row,
    label: getPrimarySystemRoleLabel([row.slug], t) ?? row.slug,
    permissions: known(row.permissions),
  }));
  const role = roles.find((item) => item.slug === slug);
  const selected = draft ?? role?.permissions.filter((p) => role.editable.includes(p)) ?? [];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label={t("adminUsersView.dropdown.roles")}
          className="rounded-md border bg-background p-2"
          value={slug}
          disabled={save.isPending}
          onChange={(e) => {
            choose(e.target.value);
            setDraft(null);
            save.reset();
          }}
        >
          <option value="">{label("allRoles")}</option>
          {roles.map((item) => (
            <option key={item.slug} value={item.slug}>
              {item.label}
            </option>
          ))}
        </select>
        {role && role.editable.length > 0 && (
          <>
            <Button disabled={!draft || save.isPending} onClick={() => save.mutate(false)}>
              {t("common.button.save")}
            </Button>
            <Button
              variant="outline"
              disabled={save.isPending}
              onClick={() => {
                if (window.confirm(label("confirmReset"))) save.mutate(true);
              }}
            >
              {label("restore")}
            </Button>
            {draft && (
              <Button
                variant="outline"
                disabled={save.isPending}
                onClick={() => {
                  setDraft(null);
                  save.reset();
                }}
              >
                {t("common.button.cancel")}
              </Button>
            )}
          </>
        )}
      </div>
      <p className="text-sm text-muted-foreground">{label("policy")}</p>
      {save.isError && <p role="alert">{t("common.toast.somethingWentWrong")}</p>}
      {save.isSuccess && <p role="status">{label("saved")}</p>}
      <PermissionsMatrix
        roles={role ? [role] : roles}
        permissionsOrder={
          role?.editable.length ? order.filter((key) => role.editable.includes(key)) : order
        }
        control={
          !role
            ? undefined
            : (key, description) =>
                role.editable.includes(key) ? (
                  <input
                    type="checkbox"
                    className="size-5 accent-primary"
                    aria-label={description}
                    data-permission={key}
                    disabled={save.isPending}
                    checked={selected.includes(key)}
                    onChange={(e) => {
                      save.reset();
                      setDraft(
                        e.target.checked ? [...selected, key] : selected.filter((k) => k !== key),
                      );
                    }}
                  />
                ) : undefined
        }
      />
    </div>
  );
}
