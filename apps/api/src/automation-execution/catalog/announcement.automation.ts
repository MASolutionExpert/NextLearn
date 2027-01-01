import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const announcementAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.ANNOUNCEMENT,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "اعلام",
    [SUPPORTED_LANGUAGES.EN]: "Announcement",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "زمانی که یک اعلان توسط ایمیل تحویل داده می شود.",
    [SUPPORTED_LANGUAGES.EN]: "Sent when an announcement is delivered by email.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.ANNOUNCEMENT,
  mappings: {
    title: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "title" },
    content: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "content" },
    button_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "button_link" },
  },
};
