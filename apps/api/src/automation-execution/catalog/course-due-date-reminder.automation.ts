import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const courseDueDateReminderAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.COURSE_DUE_DATE_REMINDER,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "دوره یادآوری به روز",
    [SUPPORTED_LANGUAGES.EN]: "Course due-date reminder",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "زمانی که یک مهلت دوره نزدیک می شود.",
    [SUPPORTED_LANGUAGES.EN]: "Sent when a course deadline is approaching.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.DEADLINE_UPCOMING,
  mappings: {
    course_name: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "course_name" },
    course_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "course_link" },
    due_date: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "due_date" },
    days_before_due_date: {
      type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD,
      field: "days_before_due_date",
    },
  },
};
