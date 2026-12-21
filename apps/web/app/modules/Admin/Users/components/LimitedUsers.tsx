import { Link } from "@remix-run/react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ApiClient } from "~/api/api-client";
import { PageWrapper } from "~/components/PageWrapper";
import { Button } from "~/components/ui/button";

export function LimitedUsers({ read, create }: { read: boolean; create: boolean }) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const directory = useQuery({
    queryKey: ["users", "directory", page],
    enabled: read,
    queryFn: async () => (await ApiClient.api.userControllerGetUserDirectory({ page })).data.data,
  });
  const rows = directory.data ?? [];
  const title = t("navigationSideBar.users");
  return (
    <PageWrapper breadcrumbs={[{ title, href: "/admin/users" }]}>
      <section className="space-y-4 rounded-xl border bg-background p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="h4">{title}</h2>
          {create && (
            <Button asChild>
              <Link to="/admin/users/new">{t("adminUsersView.button.createNew")}</Link>
            </Button>
          )}
        </div>
        {read && (
          <>
            {directory.isError ? (
              <p role="alert">{t("common.toast.somethingWentWrong")}</p>
            ) : directory.isPending ? (
              <p>{t("common.button.loading")}</p>
            ) : !rows.length ? (
              <p>{t("common.dataTable.emptyTitle")}</p>
            ) : (
              <ul className="divide-y">
                {rows.slice(0, 50).map((user) => (
                  <li className="py-3" key={user.id}>
                    <bdi>
                      {user.firstName} {user.lastName}
                    </bdi>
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
    </PageWrapper>
  );
}
