import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const magicLinkAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.MAGIC_LINK,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "لینک های جادویی",
    [SUPPORTED_LANGUAGES.EN]: "Magic link",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "زمانی که یک کاربر یک لینک بدون رمز عبور را درخواست می کند.",
    [SUPPORTED_LANGUAGES.EN]: "Sent when a user requests a passwordless login link.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.MAGIC_LINK,
  mappings: {
    magic_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "magic_link" },
  },
};
