import { invalidateLiveTrainingData } from "~/api/utils/invalidateLiveTrainingData";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { ApiClient } from "~/api/api-client";
import { getTranslatedApiErrorMessage } from "~/api/utils/getTranslatedApiErrorMessage";
import { invalidateCourseListData } from "~/api/utils/invalidateCourseListData";
import { useToast } from "~/components/ui/use-toast";

export const useDeleteCourse = (cancelClasses = false) => {
  const options = { headers: { "X-Cancel-Course-Classes": cancelClasses ? "1" : "0" } };
  const { t } = useTranslation();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: string) => await ApiClient.api.courseControllerDeleteCourse(id, options),
    onSuccess: async () => {
      await Promise.all([
        invalidateCourseListData(),
        invalidateLiveTrainingData({ includeCalendar: true }),
      ]);

      toast({
        description: t("adminCoursesView.toast.deleteCourseSuccessfully"),
      });
    },
    onError: (error) => {
      toast({
        description: getTranslatedApiErrorMessage(
          error,
          t,
          t("adminCoursesView.toast.deleteCourseFailed"),
        ),
        variant: "destructive",
      });
    },
  });
};
