import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const adminOverdueCoursesAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.ADMIN_OVERDUE_COURSES,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "دوره‌های Overdue اعلان",
    [SUPPORTED_LANGUAGES.EN]: "Overdue courses notification",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "نسبت به مدیران در مورد زبان آموزان با دوره‌های بیش از حد.",
    [SUPPORTED_LANGUAGES.EN]: "Sent to administrators about learners with overdue courses.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.ADMIN_OVERDUE_COURSES,
  mappings: {
    overdue_courses_summary: {
      type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD,
      field: "overdue_courses_summary",
    },
    courses_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "courses_link" },
  },
};
