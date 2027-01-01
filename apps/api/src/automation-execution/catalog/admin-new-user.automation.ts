import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const adminNewUserAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.ADMIN_NEW_USER,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "اطلاع رسانی کاربر جدید",
    [SUPPORTED_LANGUAGES.EN]: "New user notification",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "وقتی یک کاربر جدید ثبت نام می کند به مدیران مراجعه کنید.",
    [SUPPORTED_LANGUAGES.EN]: "Sent to administrators when a new user registers.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.ADMIN_NEW_USER,
  mappings: {
    user_name: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "user_name" },
    profile_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "profile_link" },
  },
};
