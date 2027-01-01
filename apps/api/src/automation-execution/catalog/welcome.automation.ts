import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const welcomeAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.WELCOME,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "خوش آمدید",
    [SUPPORTED_LANGUAGES.EN]: "Welcome",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "زمانی که حساب یک یادگیرنده ایجاد می شود.",
    [SUPPORTED_LANGUAGES.EN]: "Sent when a learner's account is created.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.WELCOME,
  mappings: {
    courses_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "courses_link" },
  },
};
