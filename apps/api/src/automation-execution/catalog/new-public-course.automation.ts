import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const newPublicCourseAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.NEW_PUBLIC_COURSE,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "دوره عمومی جدید",
    [SUPPORTED_LANGUAGES.EN]: "New public course",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "به زبان آموزان یک بار، اولین بار که یک دوره برای همه منتشر می شود.",
    [SUPPORTED_LANGUAGES.EN]:
      "Sent to learners once, the first time a course is published to everyone.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.NEW_PUBLIC_COURSE,
  isDisabledByDefault: true,
  mappings: {
    course_name: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "course_name" },
    course_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "course_link" },
  },
};
