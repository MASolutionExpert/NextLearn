import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const certificateExpiredAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.CERTIFICATE_EXPIRED,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "گواهی تایید شده",
    [SUPPORTED_LANGUAGES.EN]: "Certificate expired",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "سن زمانی که گواهینامه یک یادگیرنده منقضی می شود یا تنظیم می شود.",
    [SUPPORTED_LANGUAGES.EN]: "Sent when a learner's certificate expires or is reset.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.CERTIFICATE_MANUALLY_RESET,
  mappings: {
    course_name: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "course_name" },
    course_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "course_link" },
    reason: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "reason" },
  },
};
