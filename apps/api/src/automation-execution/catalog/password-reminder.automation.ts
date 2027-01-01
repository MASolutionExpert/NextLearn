import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const passwordReminderAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.PASSWORD_REMINDER,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "یادآوری",
    [SUPPORTED_LANGUAGES.EN]: "Password creation reminder",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "زمانی که یک کاربر نیاز به پایان دادن به ایجاد یک رمز عبور دارد.",
    [SUPPORTED_LANGUAGES.EN]: "Sent when a user needs to finish creating a password.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.PASSWORD_REMINDER,
  mappings: {
    create_password_link: {
      type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD,
      field: "create_password_link",
    },
  },
};
