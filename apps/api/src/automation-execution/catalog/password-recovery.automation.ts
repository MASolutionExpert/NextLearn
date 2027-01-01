import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const passwordRecoveryAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.PASSWORD_RECOVERY,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "بازیابی Password Recovery",
    [SUPPORTED_LANGUAGES.EN]: "Password recovery",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "هنگامی که یک یادگیرنده درخواست تنظیم مجدد رمز عبور می کند.",
    [SUPPORTED_LANGUAGES.EN]: "Sent when a learner requests a password reset.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.PASSWORD_RECOVERY,
  mappings: {
    name: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "name" },
    reset_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "reset_link" },
  },
};
