import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const userAssignedToCourseAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.USER_ASSIGNED_TO_COURSE,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "دوره مقدماتی",
    [SUPPORTED_LANGUAGES.EN]: "Course assignment",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "زمانی که یک یادگیرنده به یک دوره اختصاص داده می شود.",
    [SUPPORTED_LANGUAGES.EN]: "Sent when a learner is assigned to a course.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.ASSIGNMENT_WITH_DEADLINE,
  legacySettingKey: "userCourseAssignment",
  mappings: {
    course_name: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "course_name" },
    course_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "course_link" },
    formatted_course_due_date: {
      type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD,
      field: "formatted_course_due_date",
    },
  },
};
