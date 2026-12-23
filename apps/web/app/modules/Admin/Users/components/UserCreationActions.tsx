import { Link } from "@remix-run/react";
import { PERMISSIONS, SYSTEM_ROLE_SLUGS } from "@repo/shared";
import { Import, Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useCurrentUserSessionSuspense } from "~/api/queries/useCurrentUserSessionSuspense";
import { Button } from "~/components/ui/button";
import { USERS_PAGE_HANDLES } from "../../../../../e2e/data/users/handles";
import { ImportUsersModal } from "./ImportUsersModal/ImportUsersModal";
import type { UsersParams } from "~/api/queries/useUsers";

export function UserCreationActions({
  searchParams,
  onClose,
}: {
  searchParams?: UsersParams;
  onClose?: () => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { data: actor } = useCurrentUserSessionSuspense();
  const permissions = actor?.permissions ?? [];
  const admin = permissions.includes(PERMISSIONS.USER_MANAGE);
  const roles = admin
    ? Object.values(SYSTEM_ROLE_SLUGS)
    : [
        ...(permissions.includes(PERMISSIONS.USER_CREATE_STUDENT)
          ? [SYSTEM_ROLE_SLUGS.STUDENT]
          : []),
        ...(permissions.includes(PERMISSIONS.USER_CREATE_TRAINER)
          ? [SYSTEM_ROLE_SLUGS.TRAINER]
          : []),
      ];
  if (!roles.length || actor?.isSupportMode) return null;
  return (
    <>
      {(admin || permissions.includes(PERMISSIONS.USER_IMPORT)) && (
        <>
          <Button
            data-testid={USERS_PAGE_HANDLES.IMPORT_BUTTON}
            onClick={() => setOpen(true)}
            className="gap-2"
            variant="outline"
          >
            <Import className="size-4" aria-hidden />
            {t("adminUsersView.button.import")}
          </Button>
          {open && (
            <ImportUsersModal
              open
              roles={roles}
              searchParams={searchParams}
              onClose={() => {
                setOpen(false);
                onClose?.();
              }}
            />
          )}
        </>
      )}
      <Button
        asChild
        data-testid={USERS_PAGE_HANDLES.CREATE_BUTTON}
        variant="primary"
        className="gap-2"
      >
        <Link to="/admin/users/new">
          <Plus className="size-4" aria-hidden />
          {t("adminUsersView.button.createNew")}
        </Link>
      </Button>
    </>
  );
}
