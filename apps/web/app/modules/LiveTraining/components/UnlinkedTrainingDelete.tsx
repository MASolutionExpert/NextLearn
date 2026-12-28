import { PERMISSIONS } from "@repo/shared";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useDeleteLiveTraining } from "~/api/mutations/live-training/useDeleteLiveTraining";
import { useCurrentUser } from "~/api/queries/useCurrentUser";
import { Button } from "~/components/ui/button";
import { LiveTrainingDeleteDialog } from "./LiveTrainingDeleteDialog";

export function UnlinkedTrainingDelete({
  id,
  authorId,
  onDeleted,
}: {
  id: string;
  authorId: string;
  onDeleted: () => void;
}) {
  const { data: user } = useCurrentUser();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const remove = useDeleteLiveTraining();
  if (
    !user ||
    !(
      user.permissions.includes(PERMISSIONS.LIVE_TRAINING_DELETE) ||
      (user.id === authorId && user.permissions.includes(PERMISSIONS.LIVE_TRAINING_DELETE_OWN))
    )
  )
    return null;
  return (
    <>
      <Button
        type="button"
        className="shrink-0 gap-1 text-error-700"
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
      >
        <Trash2 className="size-4" aria-hidden />
        {t("liveTrainingView.actions.delete")}
      </Button>
      <LiveTrainingDeleteDialog
        open={open}
        isDeleting={remove.isPending}
        linkedLessonCount={0}
        onOpenChange={setOpen}
        onConfirm={() =>
          remove.mutate(
            { id },
            {
              onSuccess: () => {
                setOpen(false);
                onDeleted();
              },
            },
          )
        }
      />
    </>
  );
}
