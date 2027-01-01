import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const userFinishedChapterAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.USER_FINISHED_CHAPTER,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "فصل تکمیل",
    [SUPPORTED_LANGUAGES.EN]: "Chapter completion",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "زمانی که یک یادگیرنده یک فصل را تکمیل می کند.",
    [SUPPORTED_LANGUAGES.EN]: "Sent when a learner completes a chapter.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.USER_FINISHED_CHAPTER,
  legacySettingKey: "userChapterFinished",
  mappings: {
    chapter_name: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "chapter_name" },
    course_name: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "course_name" },
    course_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "course_link" },
  },
};
