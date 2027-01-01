import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  AUTOMATION_RECIPIENT_AUDIENCES,
  AUTOMATION_RECIPIENT_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const userFinishedCourseAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.USER_FINISHED_COURSE,
  recipients: {
    type: AUTOMATION_RECIPIENT_TYPES.EVENT,
    audience: AUTOMATION_RECIPIENT_AUDIENCES.LEARNER,
  },
  name: {
    [SUPPORTED_LANGUAGES.FA]: "دوره اتمام دوره",
    [SUPPORTED_LANGUAGES.EN]: "Course completion",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "زمانی که یک یادگیرنده یک دوره را تکمیل می کند.",
    [SUPPORTED_LANGUAGES.EN]: "Sent when a learner completes a course.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.COMPLETION_WITH_CERTIFICATE,
  legacySettingKey: "userCourseFinished",
  mappings: {
    course_name: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "course_name" },
    button_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "button_link" },
    has_certificate: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "has_certificate" },
  },
};
