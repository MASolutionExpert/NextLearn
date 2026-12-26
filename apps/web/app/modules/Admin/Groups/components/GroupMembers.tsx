import { PERMISSIONS } from "@repo/shared";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";
import { ApiClient } from "~/api/api-client";
import { queryClient } from "~/api/queryClient";
import { GROUPS_QUERY_KEY } from "~/api/queries/admin/useGroups";
import { useAllUsers } from "~/api/queries/useUsers";
import { useCurrentUserSessionSuspense } from "~/api/queries/useCurrentUserSessionSuspense";
import { Button } from "~/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "~/components/ui/dialog";
import { useToast } from "~/components/ui/use-toast";
import { UserCreationActions } from "../../Users/components/UserCreationActions";
import { UserCreationForm } from "../../Users/CreateNewUser.page";

export function GroupMembers({
  groupId,
  initialAction,
  beforeSave,
  busy,
}: {
  groupId?: string;
  initialAction?: string;
  beforeSave?: (action: "import" | "add") => void;
  busy?: boolean;
}) {
  const { t } = useTranslation();
  const { data: actor } = useCurrentUserSessionSuspense();
  const { toast } = useToast();
  const [open, setOpen] = useState(initialAction === "add");
  const [create, setCreate] = useState(false);
  const [term, setTerm] = useState("");
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const p = actor?.permissions ?? [];
  const manage = !!actor && !actor.isSupportMode && p.includes(PERMISSIONS.GROUP_MANAGE);
  const search = p.includes(PERMISSIONS.USER_MANAGE) || p.includes(PERMISSIONS.USER_DIRECTORY_READ);
  const canCreate =
    p.includes(PERMISSIONS.USER_MANAGE) ||
    p.includes(PERMISSIONS.USER_CREATE_STUDENT) ||
    p.includes(PERMISSIONS.USER_CREATE_TRAINER);
  useEffect(() => {
    const timer = setTimeout(() => {
      setKeyword(term.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [term]);
  const enabled =
    manage &&
    search &&
    !!groupId &&
    open &&
    !create &&
    keyword.length >= 2 &&
    keyword === term.trim();
  const results = useAllUsers({ keyword, page, perPage: 10, archived: false }, { enabled });
  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["users"] }),
      queryClient.invalidateQueries({ queryKey: [GROUPS_QUERY_KEY] }),
    ]);
  };
  const add = useMutation({
    mutationFn: (userId: string) =>
      ApiClient.api.groupControllerSetUserGroups([groupId!], { userId, mode: "append" }),
    onSuccess: async () => {
      await refresh();
      toast({ description: t("adminGroupsView.groupAdded") });
    },
    onError: () =>
      toast({ variant: "destructive", description: t("common.toast.somethingWentWrong") }),
  });
  if (!manage || (!search && !canCreate)) return null;
  const close = () => {
    setOpen(false);
    setCreate(false);
    setTerm("");
    setKeyword("");
  };
  return (
    <section className="my-5 flex flex-wrap items-center gap-3 rounded-xl border bg-background p-4">
      {beforeSave && (
        <p className="w-full text-sm text-muted-foreground">{t("adminGroupsView.groupSave")}</p>
      )}
      <UserCreationActions
        groupId={groupId}
        beforeSave={beforeSave}
        busy={busy}
        initialAction={initialAction}
        onAdd={() => setOpen(true)}
        onClose={() => void refresh()}
      />
      {groupId && (
        <Dialog
          open={open}
          onOpenChange={(v) => {
            if (!v) close();
          }}
        >
          <DialogContent
            aria-describedby={undefined}
            className="max-h-[88dvh] w-[95vw] max-w-2xl overflow-y-auto"
          >
            <DialogTitle>{t("adminGroupsView.groupAdd")}</DialogTitle>
            {search && canCreate && (
              <div className="flex flex-wrap gap-2">
                <Button variant={!create ? "primary" : "outline"} onClick={() => setCreate(false)}>
                  {t("adminGroupsView.memberSearch")}
                </Button>
                <Button variant={create ? "primary" : "outline"} onClick={() => setCreate(true)}>
                  {t("adminUsersView.button.createNew")}
                </Button>
              </div>
            )}
            {create || !search ? (
              <UserCreationForm
                groupId={groupId}
                onCreated={() => {
                  void refresh();
                  close();
                }}
              />
            ) : (
              <div className="grid min-w-0 gap-3">
                <input
                  type="search"
                  dir="auto"
                  className="w-full rounded-lg border p-3"
                  maxLength={100}
                  aria-label={t("adminGroupsView.groupSearch")}
                  placeholder={t("adminGroupsView.groupSearch")}
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                />
                {enabled &&
                  (results.isFetching ? (
                    t("common.button.loading")
                  ) : results.isError ? (
                    t("common.toast.somethingWentWrong")
                  ) : !results.data?.data.length ? (
                    t("adminGroupsView.groupEmpty")
                  ) : (
                    <>
                      {results.data.data.map((user) => (
                        <div
                          key={user.id}
                          className="flex min-w-0 items-center justify-between gap-3 border-b py-2"
                        >
                          <div className="min-w-0 break-words">
                            {user.firstName} {user.lastName}
                            <bdi dir="ltr" className="block truncate text-xs text-muted-foreground">
                              {user.email}
                            </bdi>
                          </div>
                          {user.groups.some((g) => g.id === groupId) ? (
                            t("adminGroupsView.groupJoined")
                          ) : (
                            <Button disabled={add.isPending} onClick={() => add.mutate(user.id)}>
                              {t("adminGroupsView.groupAdd")}
                            </Button>
                          )}
                        </div>
                      ))}
                      <div className="flex gap-3">
                        {page > 1 && <Button onClick={() => setPage(page - 1)}>{page - 1}</Button>}
                        {page * 10 < results.data.pagination.totalItems && (
                          <Button onClick={() => setPage(page + 1)}>{page + 1}</Button>
                        )}
                      </div>
                    </>
                  ))}
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}
