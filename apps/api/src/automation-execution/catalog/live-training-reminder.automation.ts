import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const liveTrainingReminderAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.LIVE_TRAINING_REMINDER,
  legacyDescription: "Sent when a live training is reminder.",
  name: {
    [SUPPORTED_LANGUAGES.FA]: "آموزش زنده یادآوری",
    [SUPPORTED_LANGUAGES.EN]: "Live training reminder",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "به عنوان یک یادآوری برای یک آموزش زنده آینده.",
    [SUPPORTED_LANGUAGES.EN]: "Sent as a reminder for an upcoming live training.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.LIVE_TRAINING_REMINDER,
  mappings: {
    title: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "title" },
    content: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "content" },
    live_training_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "live_training_link" },
  },
};
