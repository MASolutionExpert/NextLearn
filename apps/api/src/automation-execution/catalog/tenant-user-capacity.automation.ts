import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const tenantUserCapacityAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.TENANT_USER_CAPACITY,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "قابلیت هشدار کاربر",
    [SUPPORTED_LANGUAGES.EN]: "User capacity alert",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]:
      "نسبت به مدیران زمانی که سازمان به محدودیت کاربر خود نزدیک می شود، به آن می رسد یا از اسلات های کاربر خارج می شود.",
    [SUPPORTED_LANGUAGES.EN]:
      "Sent to administrators when the organization approaches its user limit, reaches it, or runs out of user slots.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.TENANT_USER_CAPACITY,
  mappings: {
    capacity_title: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "capacity_title" },
    capacity_message: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "capacity_message" },
    active_users_count: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "active_users_count" },
    max_users: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "max_users" },
    allowed_users_count: {
      type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD,
      field: "allowed_users_count",
    },
    users_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "users_link" },
  },
};
