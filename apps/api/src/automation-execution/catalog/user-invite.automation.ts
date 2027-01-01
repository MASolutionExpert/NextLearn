import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const userInviteAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.USER_INVITE,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "دعوت کاربر",
    [SUPPORTED_LANGUAGES.EN]: "User invitation",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "زمانی که یک کاربر به پلت فرم دعوت می شود.",
    [SUPPORTED_LANGUAGES.EN]: "Sent when a user is invited to the platform.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.USER_INVITE,
  mappings: {
    invited_by_user_name: {
      type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD,
      field: "invited_by_user_name",
    },
    create_password_link: {
      type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD,
      field: "create_password_link",
    },
  },
};
