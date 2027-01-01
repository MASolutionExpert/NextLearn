import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const liveTrainingEndedAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.LIVE_TRAINING_ENDED,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "آموزش زنده به پایان رسید",
    [SUPPORTED_LANGUAGES.EN]: "Live training ended",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "زمانی که یک آموزش زنده به پایان می رسد.",
    [SUPPORTED_LANGUAGES.EN]: "Sent when a live training is ended.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.LIVE_TRAINING_ENDED,
  mappings: {
    title: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "title" },
    content: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "content" },
    live_training_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "live_training_link" },
  },
};
