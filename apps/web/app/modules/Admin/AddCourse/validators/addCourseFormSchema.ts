import { MAX_COURSE_TITLE_LENGTH, SUPPORTED_LANGUAGES } from "@repo/shared";
import { z } from "zod";

import { MAX_COURSE_DESCRIPTION_HTML_LENGTH } from "../constants";

import type i18next from "i18next";

export const addCourseFormSchema = (t: typeof i18next.t) =>
  z.object({
    title: z
      .string()
      .min(2, t("adminCourseView.settings.validation.titleMinLength"))
      .max(
        MAX_COURSE_TITLE_LENGTH,
        t("adminCourseView.settings.validation.titleMaxLength", { max: MAX_COURSE_TITLE_LENGTH }),
      ),
    description: z
      .string()
      .min(2, t("adminCourseView.settings.validation.descriptionMinLength"))
      .max(MAX_COURSE_DESCRIPTION_HTML_LENGTH),
    categoryId: z.string().min(1, t("adminCourseView.settings.validation.categoryRequired")),
    thumbnailUrl: z.union([z.string().url("Invalid image URL"), z.string().length(0)]).optional(),
    thumbnailS3Key: z.string().optional(),
    language: z.nativeEnum(SUPPORTED_LANGUAGES),
  });

export type AddCourseFormValues = z.infer<ReturnType<typeof addCourseFormSchema>>;
