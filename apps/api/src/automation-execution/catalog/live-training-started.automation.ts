import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const liveTrainingStartedAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.LIVE_TRAINING_STARTED,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "آموزش زنده آغاز شد",
    [SUPPORTED_LANGUAGES.EN]: "Live training started",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "زمانی که یک آموزش زنده شروع می شود.",
    [SUPPORTED_LANGUAGES.EN]: "Sent when a live training is started.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.LIVE_TRAINING_STARTED,
  mappings: {
    title: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "title" },
    content: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "content" },
    live_training_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "live_training_link" },
  },
};
