import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  AUTOMATION_RECIPIENT_AUDIENCES,
  AUTOMATION_RECIPIENT_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const adminFinishedCourseAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.ADMIN_FINISHED_COURSE,
  triggerEventKind: AUTOMATION_EVENT_KINDS.USER_FINISHED_COURSE,
  recipients: {
    type: AUTOMATION_RECIPIENT_TYPES.EVENT,
    audience: AUTOMATION_RECIPIENT_AUDIENCES.ADMINISTRATORS,
  },
  name: {
    [SUPPORTED_LANGUAGES.FA]: "اطلاع رسانی پایان دوره مدیریت",
    [SUPPORTED_LANGUAGES.EN]: "Admin course completion notification",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "سن به مدیران زمانی که یک یادگیرنده یک دوره را تکمیل می کند.",
    [SUPPORTED_LANGUAGES.EN]: "Sent to administrators when a learner completes a course.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.ADMIN_FINISHED_COURSE,
  mappings: {
    user_name: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "user_name" },
    course_name: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "course_name" },
    progress_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "progress_link" },
  },
};
