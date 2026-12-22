import { PERMISSIONS } from "@repo/shared";
import { useCurrentUserSessionSuspense } from "~/api/queries/useCurrentUserSessionSuspense";
import { ImportUsersModal } from "./ImportUsersModal/ImportUsersModal";
import { DirectoryGroups } from "./DirectoryGroups";
import { MAX_USER_NAME_LENGTH } from "@repo/shared";
import { useDirectoryEdit } from "~/api/mutations/admin/useDirectoryEdit";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Badge } from "~/components/ui/badge";
import { Link } from "@remix-run/react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ApiClient } from "~/api/api-client";
import { PageWrapper } from "~/components/PageWrapper";
import { Button } from "~/components/ui/button";

export function LimitedUsers({ read, create }: { read: boolean; create: boolean }) {
  const { t } = useTranslation();
  const { data: actor } = useCurrentUserSessionSuspense();
  const groups =
    actor?.permissions.includes(PERMISSIONS.GROUP_MANAGE) &&
    actor.permissions.includes(PERMISSIONS.GROUP_READ);
  const [groupUser, setGroupUser] = useState<string>();
  const [importOpen, setImportOpen] = useState(false);
  const edit = useDirectoryEdit();
  const [target, setTarget] = useState<{
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null>(null);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState("");
  const directory = useQuery({
    queryKey: ["users", "directory", page, keyword],
    enabled: read,
    gcTime: 0,
    queryFn: async () =>
      (await ApiClient.api.userControllerGetUserDirectory({ page, keyword: keyword || undefined }))
        .data.data,
  });
  const rows = directory.data ?? [];
  const title = t("navigationSideBar.users");
  return (
    <PageWrapper breadcrumbs={[{ title, href: "/admin/users" }]}>
      <section className="space-y-4 rounded-xl border bg-background p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="h4">{title}</h2>
          <div className="flex flex-wrap gap-2">
            {groups && (
              <Button variant="outline" asChild>
                <Link to="/admin/groups">{t("navigationSideBar.groups")}</Link>
              </Button>
            )}
            {create && actor?.permissions.includes(PERMISSIONS.USER_IMPORT) && (
              <>
                <Button variant="outline" onClick={() => setImportOpen(true)}>
                  {t("adminUsersView.button.import")}
                </Button>
                {importOpen && (
                  <ImportUsersModal
                    open
                    onClose={() => {
                      setImportOpen(false);
                      void directory.refetch();
                    }}
                  />
                )}
              </>
            )}
            {groups && groupUser && (
              <DirectoryGroups
                key={groupUser}
                userId={groupUser}
                close={() => setGroupUser(undefined)}
              />
            )}
            {create && (
              <Button asChild>
                <Link to="/admin/users/new">{t("adminUsersView.button.createNew")}</Link>
              </Button>
            )}
          </div>
        </div>
        {read && (
          <>
            <form
              className="flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                setKeyword(String(new FormData(event.currentTarget).get("keyword") ?? "").trim());
                setPage(1);
              }}
            >
              <Input
                name="keyword"
                dir="auto"
                type="search"
                maxLength={100}
                aria-label={t("identity.search")}
                placeholder={t("identity.search")}
                onChange={(event) => {
                  if (!event.target.value) {
                    setKeyword("");
                    setPage(1);
                  }
                }}
              />
              <Button type="submit">{t("identity.find")}</Button>
            </form>
            {directory.isError ? (
              <p role="alert">{t("common.toast.somethingWentWrong")}</p>
            ) : directory.isPending ? (
              <p>{t("common.button.loading")}</p>
            ) : !rows.length ? (
              <p>{t("common.dataTable.emptyTitle")}</p>
            ) : (
              <ul className="divide-y">
                {rows.slice(0, 50).map((user) => (
                  <li className="flex flex-wrap items-center gap-3 py-3" key={user.id}>
                    <div className="min-w-0 flex-1 break-words">
                      <bdi>
                        {user.firstName} {user.lastName}
                      </bdi>
                      {user.email && (
                        <p dir="ltr" className="body-sm text-left text-neutral-600">
                          {user.email}
                        </p>
                      )}
                    </div>
                    <Badge variant="outline">
                      {t(user.role === "trainer" ? "common.roles.trainer" : "common.roles.student")}
                    </Badge>
                    {groups && (
                      <Button variant="outline" size="sm" onClick={() => setGroupUser(user.id)}>
                        {t("navigationSideBar.groups")}
                      </Button>
                    )}
                    {user.canEdit && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          edit.reset();
                          setTarget({
                            id: user.id,
                            firstName: user.firstName,
                            lastName: user.lastName,
                            email: user.email ?? "",
                          });
                        }}
                      >
                        {t("directoryEdit.edit")}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <div className="flex gap-2">
              <Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>
                {t("common.button.previous")}
              </Button>
              <Button
                variant="outline"
                disabled={rows.length <= 50}
                onClick={() => setPage(page + 1)}
              >
                {t("common.button.next")}
              </Button>
            </div>
          </>
        )}
      </section>
      <Dialog
        open={!!target}
        onOpenChange={(open) => {
          if (!open && !edit.isPending) setTarget(null);
        }}
      >
        <DialogContent>
          {target && (
            <form
              className="grid gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                edit.mutate(target, { onSuccess: () => setTarget(null) });
              }}
            >
              <DialogHeader>
                <DialogTitle>{t("directoryEdit.edit")}</DialogTitle>
              </DialogHeader>
              {(["firstName", "lastName", "email"] as const).map((field) => (
                <div key={field} className="grid gap-2">
                  <Label htmlFor={"edit-" + field}>{t(`adminUserView.field.${field}`)}</Label>
                  <Input
                    required={field !== "email"}
                    disabled={edit.isPending}
                    id={"edit-" + field}
                    type={field === "email" ? "email" : "text"}
                    dir={field === "email" ? "ltr" : "auto"}
                    maxLength={field === "email" ? 254 : MAX_USER_NAME_LENGTH}
                    value={target[field]}
                    onChange={(event) => setTarget({ ...target, [field]: event.target.value })}
                  />
                </div>
              ))}
              {edit.isError && <p role="alert">{t("common.toast.somethingWentWrong")}</p>}
              <DialogFooter>
                <DialogClose asChild>
                  <Button disabled={edit.isPending} variant="outline" type="button">
                    {t("common.button.cancel")}
                  </Button>
                </DialogClose>
                <Button type="submit" disabled={edit.isPending}>
                  {t("adminEnvsView.overview.saveChanges")}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </PageWrapper>
  );
}
