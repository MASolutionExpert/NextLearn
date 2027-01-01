import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const certificateExpirationWarningAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.CERTIFICATE_EXPIRATION_WARNING,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "گواهی هشدار",
    [SUPPORTED_LANGUAGES.EN]: "Certificate expiration warning",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "قبل از اینکه گواهینامه یک یادگیرنده منقضی شود.",
    [SUPPORTED_LANGUAGES.EN]: "Sent before a learner's certificate expires.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.CERTIFICATE_EXPIRATION_WARNING,
  mappings: {
    course_name: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "course_name" },
    course_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "course_link" },
    expires_at: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "expires_at" },
  },
};
