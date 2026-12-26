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
  groupId,
  onAdd,
  beforeSave,
  initialAction,
  busy,
  searchParams,
  onClose,
}: {
  groupId?: string;
  onAdd?: () => void;
  beforeSave?: (action: "add" | "import") => void;
  initialAction?: string;
  busy?: boolean;
  searchParams?: UsersParams;
  onClose?: () => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(initialAction === "import");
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
  if ((!roles.length && !onAdd) || actor?.isSupportMode) return null;
  return (
    <>
      {!!roles.length && (admin || permissions.includes(PERMISSIONS.USER_IMPORT)) && (
        <>
          <Button
            data-testid={USERS_PAGE_HANDLES.IMPORT_BUTTON}
            type="button"
            disabled={busy}
            onClick={() => (beforeSave ? beforeSave("import") : setOpen(true))}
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
              groupId={groupId}
              searchParams={searchParams}
              onClose={() => {
                setOpen(false);
                onClose?.();
              }}
            />
          )}
        </>
      )}
      {onAdd ? (
        <Button
          type="button"
          disabled={busy}
          onClick={() => (beforeSave ? beforeSave("add") : onAdd())}
        >
          <Plus className="size-4" />
          {t("adminGroupsView.groupAdd")}
        </Button>
      ) : (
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
      )}
    </>
  );
}
