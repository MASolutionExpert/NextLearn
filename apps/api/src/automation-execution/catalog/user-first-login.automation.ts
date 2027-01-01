import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const userFirstLoginAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.USER_FIRST_LOGIN,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "اولین ورود ورود",
    [SUPPORTED_LANGUAGES.EN]: "First login",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "پس از اولین ورود موفق یک یادگیرنده.",
    [SUPPORTED_LANGUAGES.EN]: "Sent after a learner's first successful login.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.USER_FIRST_LOGIN,
  legacySettingKey: "userFirstLogin",
  mappings: {
    name: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "name" },
    courses_url: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "courses_url" },
  },
};
