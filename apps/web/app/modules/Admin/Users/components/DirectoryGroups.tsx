import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ApiClient } from "~/api/api-client";
import { GROUPS_QUERY_KEY } from "~/api/queries/admin/useGroups";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import { Dialog, DialogContent, DialogTitle, DialogFooter } from "~/components/ui/dialog";
import { useLanguageStore } from "~/modules/Dashboard/Settings/Language/LanguageStore";

export function DirectoryGroups({ userId, close }: { userId: string; close: () => void }) {
  const { t } = useTranslation();
  const language = useLanguageStore((s) => s.language);
  const client = useQueryClient();
  const groups = useQuery({
    queryKey: [GROUPS_QUERY_KEY, "all-options", language],
    queryFn: async () => {
      const items: { id: string; name: string }[] = [];
      for (let page = 1; ; page++) {
        const { data } = await ApiClient.api.groupControllerGetAllGroups({
          language,
          page,
          perPage: 100,
        });
        items.push(...data.data.map(({ id, name }) => ({ id, name })));
        if (items.length >= data.pagination.totalItems) return items;
        if (!data.data.length) throw Error("Incomplete groups");
      }
    },
  });
  const membership = useQuery({
    queryKey: [GROUPS_QUERY_KEY, "membership", userId],
    gcTime: 0,
    queryFn: async () => {
      const ids: string[] = [];
      for (let page = 1; ; page++) {
        const { data } = await ApiClient.api.groupControllerGetUserGroups(userId, {
          page,
          perPage: 100,
        });
        ids.push(...data.data.map((g) => g.id));
        if (ids.length >= data.pagination.totalItems) return ids;
        if (!data.data.length) throw Error("Incomplete membership");
      }
    },
  });
  const [selection, setSelection] = useState<string[]>();
  const selected = selection ?? membership.data ?? [];
  const save = useMutation({
    mutationFn: (ids: string[]) => ApiClient.api.groupControllerSetUserGroups(ids, { userId }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: [GROUPS_QUERY_KEY] });
      close();
    },
  });
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !save.isPending) close();
      }}
    >
      <DialogContent>
        <DialogTitle>{t("navigationSideBar.groups")}</DialogTitle>
        {(membership.isError || groups.isError || save.isError) && (
          <p role="alert">{t("common.toast.somethingWentWrong")}</p>
        )}
        {membership.isLoading || groups.isLoading ? (
          <p>{t("common.button.loading")}</p>
        ) : (
          membership.data && (
            <div className="max-h-72 overflow-auto space-y-3">
              {!groups.data?.length && <p>{t("common.dataTable.emptyTitle")}</p>}
              {groups.data?.map((g) => (
                <label key={g.id} className="flex items-center gap-2">
                  <Checkbox
                    disabled={save.isPending}
                    checked={selected.includes(g.id)}
                    onCheckedChange={(on) =>
                      setSelection(on ? [...selected, g.id] : selected.filter((id) => id !== g.id))
                    }
                  />
                  {g.name}
                </label>
              ))}
            </div>
          )
        )}
        <DialogFooter>
          <Button variant="outline" disabled={save.isPending} onClick={close}>
            {t("common.button.cancel")}
          </Button>
          <Button disabled={!selection || save.isPending} onClick={() => save.mutate(selected)}>
            {t("common.button.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
