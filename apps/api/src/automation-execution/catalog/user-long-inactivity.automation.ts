import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const userLongInactivityAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.USER_LONG_INACTIVITY,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "یادآوری طولانی مدت",
    [SUPPORTED_LANGUAGES.EN]: "Long inactivity reminder",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "زمانی که یک یادگیرنده برای مدت طولانی غیر فعال بوده است.",
    [SUPPORTED_LANGUAGES.EN]: "Sent when a learner has been inactive for a longer period.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.LONG_INACTIVITY_COURSE,
  legacySettingKey: "userLongInactivity",
  mappings: {
    course_name: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "course_name" },
    course_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "course_link" },
  },
};
