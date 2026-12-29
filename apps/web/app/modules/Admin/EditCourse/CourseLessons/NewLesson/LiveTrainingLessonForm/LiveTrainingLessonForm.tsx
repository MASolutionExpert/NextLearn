import { Link } from "@remix-run/react";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

import { useDeleteLesson } from "~/api/mutations/admin/useDeleteLesson";
import { FormTextField } from "~/components/Form/FormTextField";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader } from "~/components/ui/card";
import { Form } from "~/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { TooltipProvider } from "~/components/ui/tooltip";
import { useLessonLeaveConfirmation } from "~/hooks/useLessonLeaveConfirmation";
import DeleteConfirmationModal from "~/modules/Admin/components/DeleteConfirmationModal";
import LeaveConfirmationModal from "~/modules/Admin/components/LeaveConfirmationModal";
import { LiveTrainingFormFields } from "~/modules/LiveTraining/components/LiveTrainingFormFields";

import { LIVE_TRAINING_LESSON_FORM_HANDLES } from "../../../../../../../e2e/data/curriculum/handles";
import { ContentTypes, DeleteContentType } from "../../../EditCourse.types";
import Breadcrumb from "../components/Breadcrumb";

import { LIVE_TRAINING_LESSON_FORM_MODES } from "./liveTrainingLessonForm.types";
import { ScheduledLiveTrainingList } from "./ScheduledLiveTrainingList";
import { useLiveTrainingLessonForm } from "./useLiveTrainingLessonForm";

import type { Chapter, Lesson } from "../../../EditCourse.types";
import type { SupportedLanguages } from "@repo/shared";

type LiveTrainingLessonFormProps = {
  chapterToEdit: Chapter | null;
  language: SupportedLanguages;
  lessonToEdit: Lesson | null;
  baseLanguageLesson: Lesson | null;
  setContentTypeToDisplay: (contentTypeToDisplay: string) => void;
  setSelectedLesson: (selectedLesson: Lesson | null) => void;
};

export function LiveTrainingLessonForm({
  chapterToEdit,
  language,
  lessonToEdit,
  baseLanguageLesson,
  setContentTypeToDisplay,
  setSelectedLesson,
}: LiveTrainingLessonFormProps) {
  const { t } = useTranslation();
  const { mutateAsync: deleteLesson } = useDeleteLesson();
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const {
    canCreateLiveTraining,
    currentLanguageHasLiveTraining,
    form,
    formMode,
    isPending,
    isLoadingScheduledLiveTrainings,
    canSelectTrainer,
    trainerSearch,
    setTrainerSearch,
    trainers,
    setTrainers,
    trainerResults,
    engineMissing,
    isOnlineDeliveryAvailable,
    liveTrainingFormFieldErrors,
    liveTrainingFormError,
    liveTrainingFormState,
    onSubmit,
    onSubmitEdit,
    scheduledLiveTrainings,
    meetingListError,
    selectedLiveTrainingId,
    setSelectedLiveTrainingId,
    updateFormMode,
    updateLiveTrainingFormState,
  } = useLiveTrainingLessonForm({
    chapterToEdit,
    language,
    lessonToEdit,
    setContentTypeToDisplay,
  });
  const isEditMode = Boolean(lessonToEdit);
  const linkedLiveTrainingId = lessonToEdit?.liveTrainingId ?? null;
  const shouldShowAssignmentTabs = !isEditMode || !currentLanguageHasLiveTraining;
  const leaveLessonForm = useCallback(
    () => setContentTypeToDisplay(ContentTypes.EMPTY),
    [setContentTypeToDisplay],
  );
  const { handleCancel, isLeaveModalOpen, onCancelLeaveModal, onDiscardLeaveModal } =
    useLessonLeaveConfirmation(leaveLessonForm);

  const handleDelete = async () => {
    if (!lessonToEdit || !chapterToEdit) return;

    await deleteLesson({
      chapterId: chapterToEdit.id,
      lessonId: lessonToEdit.id,
    });

    setIsDeleteModalOpen(false);
    setContentTypeToDisplay(ContentTypes.EMPTY);
    setSelectedLesson(null);
  };

  return (
    <Card data-testid={LIVE_TRAINING_LESSON_FORM_HANDLES.ROOT}>
      <CardHeader className="px-8 pb-6 pt-8">
        <Breadcrumb
          lessonLabel={t("adminCourseView.curriculum.lesson.other.liveTraining")}
          setContentTypeToDisplay={setContentTypeToDisplay}
          setSelectedLesson={setSelectedLesson}
        />
        <div className="h5 text-neutral-950">
          {t(
            isEditMode
              ? "adminCourseView.curriculum.lesson.liveTraining.editTitle"
              : "adminCourseView.curriculum.lesson.liveTraining.createTitle",
          )}
        </div>
      </CardHeader>
      <CardContent className="px-4 sm:px-8">
        <TooltipProvider delayDuration={0}>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(isEditMode ? onSubmitEdit : onSubmit)}
              className="flex flex-col gap-y-6"
            >
              {engineMissing &&
                shouldShowAssignmentTabs &&
                liveTrainingFormState.deliveryType === "online" && (
                  <p role="status" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
                    {t("classroom.warning")}
                  </p>
                )}
              <FormTextField
                data-testid={LIVE_TRAINING_LESSON_FORM_HANDLES.TITLE_INPUT}
                name="title"
                control={form.control}
                label={t("adminCourseView.curriculum.lesson.liveTraining.lessonTitle")}
                placeholder={
                  baseLanguageLesson?.title ||
                  t("adminCourseView.curriculum.lesson.liveTraining.lessonTitlePlaceholder")
                }
                required
              />

              {isEditMode && currentLanguageHasLiveTraining && (
                <section className="rounded-md border border-neutral-200 bg-neutral-50 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-sm font-medium text-neutral-950">
                        {t("adminCourseView.curriculum.lesson.liveTraining.linkedTitle")}
                      </h3>
                      <p className="mt-1 text-sm text-neutral-600">
                        {t("adminCourseView.curriculum.lesson.liveTraining.linkedDescription")}
                      </p>
                    </div>
                    {linkedLiveTrainingId && (
                      <Button asChild type="button" variant="outline" className="gap-2">
                        <Link to={`/live-training/${linkedLiveTrainingId}`}>
                          {t("adminCourseView.curriculum.lesson.liveTraining.openLiveTraining")}
                        </Link>
                      </Button>
                    )}
                  </div>
                </section>
              )}

              {isEditMode && !currentLanguageHasLiveTraining && (
                <section className="rounded-md border border-neutral-200 bg-neutral-50 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-sm font-medium text-neutral-950">
                        {t("adminCourseView.curriculum.lesson.liveTraining.languageMissingTitle")}
                      </h3>
                      <p className="mt-1 text-sm text-neutral-600">
                        {t(
                          "adminCourseView.curriculum.lesson.liveTraining.languageMissingDescription",
                        )}
                      </p>
                    </div>
                    {linkedLiveTrainingId && (
                      <Button asChild type="button" variant="outline" className="gap-2">
                        <Link to={`/live-training/${linkedLiveTrainingId}`}>
                          {t("adminCourseView.curriculum.lesson.liveTraining.openBaseLiveTraining")}
                        </Link>
                      </Button>
                    )}
                  </div>
                </section>
              )}

              {shouldShowAssignmentTabs && (
                <>
                  {canCreateLiveTraining ? (
                    <Tabs
                      value={formMode}
                      onValueChange={(value) => updateFormMode(value as typeof formMode)}
                    >
                      <TabsList className="h-auto w-full max-w-full flex-wrap bg-neutral-100 p-1">
                        <TabsTrigger value={LIVE_TRAINING_LESSON_FORM_MODES.CREATE_NEW}>
                          {t("adminCourseView.curriculum.lesson.liveTraining.createNewTab")}
                        </TabsTrigger>
                        <TabsTrigger value={LIVE_TRAINING_LESSON_FORM_MODES.LINK_EXISTING}>
                          {t("meetings.choose")}
                        </TabsTrigger>
                      </TabsList>

                      <TabsContent
                        value={LIVE_TRAINING_LESSON_FORM_MODES.CREATE_NEW}
                        className="mt-5"
                      >
                        <div className="grid gap-2">
                          <LiveTrainingFormFields
                            errors={liveTrainingFormFieldErrors}
                            formState={liveTrainingFormState}
                            onFormStateChange={updateLiveTrainingFormState}
                            idPrefix="lesson-live-training"
                            portalledDatePicker
                            isOnlineDeliveryAvailable={isOnlineDeliveryAvailable}
                          />
                          {canSelectTrainer && (
                            <div className="grid min-w-0 gap-2 rounded-lg border p-3">
                              <label className="grid gap-2 text-sm font-medium">
                                {t("classroom.trainer")}
                                <input
                                  type="search"
                                  className="min-w-0 rounded-md border p-2"
                                  value={trainerSearch}
                                  placeholder={t("classroom.search")}
                                  onChange={(e) => setTrainerSearch(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") e.preventDefault();
                                  }}
                                />
                              </label>
                              <div className="flex flex-wrap gap-2">
                                {trainers.map((x) => (
                                  <Button
                                    type="button"
                                    key={x.id}
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      setTrainers((old) => old.filter((y) => x.id !== y.id))
                                    }
                                  >
                                    {x.name} ×
                                  </Button>
                                ))}
                              </div>
                              {trainerResults?.length === 0 && (
                                <p className="text-sm">{t("classroom.none")}</p>
                              )}
                              {trainerResults
                                ?.filter((x) => !trainers.some((y) => y.id === x.id))
                                .map((x) => (
                                  <button
                                    type="button"
                                    key={x.id}
                                    className="truncate rounded-md p-2 text-start hover:bg-neutral-100"
                                    onClick={() => {
                                      setTrainers((old) => [
                                        ...old,
                                        { id: x.id, name: x.firstName + " " + x.lastName },
                                      ]);
                                      setTrainerSearch("");
                                    }}
                                  >
                                    + {x.firstName} {x.lastName} <bdi>{x.email}</bdi>
                                  </button>
                                ))}
                            </div>
                          )}
                          {liveTrainingFormError && (
                            <p className="text-sm font-medium text-error-600">
                              {liveTrainingFormError}
                            </p>
                          )}
                        </div>
                      </TabsContent>

                      <TabsContent
                        value={LIVE_TRAINING_LESSON_FORM_MODES.LINK_EXISTING}
                        className="mt-5"
                      >
                        <ScheduledLiveTrainingList
                          failed={meetingListError}
                          error={liveTrainingFormError}
                          isLoading={isLoadingScheduledLiveTrainings}
                          liveTrainings={scheduledLiveTrainings}
                          selectedLiveTrainingId={selectedLiveTrainingId}
                          onSelect={setSelectedLiveTrainingId}
                        />
                      </TabsContent>
                    </Tabs>
                  ) : (
                    <div className="mt-1 grid gap-3">
                      <h3 className="text-sm font-medium text-neutral-950">
                        {t("meetings.choose")}
                      </h3>
                      <ScheduledLiveTrainingList
                        failed={meetingListError}
                        error={liveTrainingFormError}
                        isLoading={isLoadingScheduledLiveTrainings}
                        liveTrainings={scheduledLiveTrainings}
                        selectedLiveTrainingId={selectedLiveTrainingId}
                        onSelect={setSelectedLiveTrainingId}
                      />
                    </div>
                  )}
                </>
              )}

              <div className="flex gap-x-3">
                <Button
                  data-testid={LIVE_TRAINING_LESSON_FORM_HANDLES.SAVE_BUTTON}
                  type="submit"
                  disabled={
                    isPending ||
                    (shouldShowAssignmentTabs &&
                      formMode === LIVE_TRAINING_LESSON_FORM_MODES.LINK_EXISTING &&
                      !selectedLiveTrainingId)
                  }
                >
                  {t("common.button.save")}
                </Button>
                <Button
                  data-testid={
                    isEditMode
                      ? LIVE_TRAINING_LESSON_FORM_HANDLES.DELETE_BUTTON
                      : LIVE_TRAINING_LESSON_FORM_HANDLES.CANCEL_BUTTON
                  }
                  type="button"
                  variant="outline"
                  onClick={isEditMode ? () => setIsDeleteModalOpen(true) : handleCancel}
                  className={
                    isEditMode
                      ? "border border-red-500 bg-transparent text-red-500 hover:bg-red-100"
                      : undefined
                  }
                >
                  {isEditMode ? t("common.button.delete") : t("common.button.cancel")}
                </Button>
              </div>
            </form>
          </Form>
        </TooltipProvider>
      </CardContent>
      <DeleteConfirmationModal
        open={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onDelete={handleDelete}
        contentType={DeleteContentType.LIVE_TRAINING}
        testIds={{
          dialog: LIVE_TRAINING_LESSON_FORM_HANDLES.DELETE_DIALOG,
          confirmButton: LIVE_TRAINING_LESSON_FORM_HANDLES.DELETE_DIALOG_CONFIRM_BUTTON,
          cancelButton: LIVE_TRAINING_LESSON_FORM_HANDLES.DELETE_DIALOG_CANCEL_BUTTON,
        }}
      />
      <LeaveConfirmationModal
        open={isLeaveModalOpen}
        onCancel={onCancelLeaveModal}
        onDiscard={onDiscardLeaveModal}
      />
    </Card>
  );
}
