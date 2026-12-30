import { AddMaterialTile } from "../LiveTrainingMaterials";
import { useUploadLiveTrainingResource } from "~/api/mutations/live-training/useUploadLiveTrainingResource";
import { LIVE_TRAINING_RESOURCE_RELATIONSHIP_TYPES, LIVE_TRAINING_STATUSES } from "@repo/shared";
import { useTranslation } from "react-i18next";

import { useOpenLiveTrainingResource } from "~/api/mutations/live-training/useOpenLiveTrainingResource";
import { useLanguageStore } from "~/modules/Dashboard/Settings/Language/LanguageStore";

import { MeetingMaterialList } from "./MeetingMaterialList";

import type { LiveTrainingDetails } from "~/modules/LiveTraining/liveTraining.types";

type LiveTrainingMeetingMaterialsPanelProps = {
  liveTraining: LiveTrainingDetails;
  canViewAllMaterials: boolean;
};

type LiveTrainingMeetingMaterial = LiveTrainingDetails["materials"]["before"][number];

export function LiveTrainingMeetingMaterialsPanel({
  liveTraining,
  canViewAllMaterials,
}: LiveTrainingMeetingMaterialsPanelProps) {
  const { t } = useTranslation();
  const language = useLanguageStore((state) => state.language);
  const upload = useUploadLiveTrainingResource();
  const { mutate: openResource } = useOpenLiveTrainingResource();
  const shouldShowAfterLockedMessage =
    !canViewAllMaterials &&
    liveTraining.status !== LIVE_TRAINING_STATUSES.ENDED &&
    liveTraining.materials.after.length === 0;
  const afterEmptyMessage = shouldShowAfterLockedMessage
    ? t("liveTrainingView.files.afterLocked")
    : t("liveTrainingView.meeting.noMaterials");

  const present = canViewAllMaterials
    ? (material: LiveTrainingMeetingMaterial) => {
        const target = window.open("about:blank", "_blank");
        if (!target) {
          handleOpen(material);
          return;
        }
        target.opener = null;
        openResource({
          liveTrainingId: liveTraining.id,
          resourceId: material.resourceId,
          language,
          filename: material.title,
          preview: target,
        });
      }
    : undefined;
  const handleOpen = (material: LiveTrainingMeetingMaterial) => {
    openResource({
      liveTrainingId: liveTraining.id,
      resourceId: material.resourceId,
      language,
      filename: material.title,
    });
  };

  return (
    <div className="grid min-w-0 content-start gap-4">
      {canViewAllMaterials && (
        <>
          <p className="text-sm">{t("meetings.presentationHint")}</p>
          <AddMaterialTile
            title={t("meetings.uploadPresentation")}
            inputTestId="meeting-upload"
            isUploading={upload.isPending}
            onFilesSelected={async (files) => {
              for (const file of Array.from(files ?? [])) {
                try {
                  await upload.mutateAsync({
                    liveTrainingId: liveTraining.id,
                    file,
                    language,
                    relationshipType: LIVE_TRAINING_RESOURCE_RELATIONSHIP_TYPES.BEFORE,
                  });
                } catch {
                  break;
                }
              }
            }}
          />
        </>
      )}
      <MeetingMaterialList
        title={t("liveTrainingView.meeting.beforeMaterials")}
        materials={liveTraining.materials.before}
        emptyMessage={t("liveTrainingView.meeting.noMaterials")}
        onOpen={handleOpen}
        onPresent={present}
      />
      <MeetingMaterialList
        title={t("liveTrainingView.meeting.afterMaterials")}
        materials={liveTraining.materials.after}
        emptyMessage={afterEmptyMessage}
        onOpen={handleOpen}
        onPresent={present}
      />
    </div>
  );
}
