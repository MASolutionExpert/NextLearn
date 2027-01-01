import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const userShortInactivityAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.USER_SHORT_INACTIVITY,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "یادآوری کوتاه مدت",
    [SUPPORTED_LANGUAGES.EN]: "Short inactivity reminder",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "زمانی که یک یادگیرنده به تازگی پیشرفت را متوقف کرده است.",
    [SUPPORTED_LANGUAGES.EN]: "Sent when a learner has recently stopped progressing.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.SHORT_INACTIVITY_COURSE,
  legacySettingKey: "userShortInactivity",
  mappings: {
    course_name: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "course_name" },
    course_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "course_link" },
  },
};
