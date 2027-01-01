import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const forumMentionAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.FORUM_MENTION,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "انجمن ذکر",
    [SUPPORTED_LANGUAGES.EN]: "Forum mention",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "زمانی که یک کاربر در یک موضوع انجمن ذکر شده است.",
    [SUPPORTED_LANGUAGES.EN]: "Sent when a user is mentioned in a forum topic.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.FORUM_MENTION,
  mappings: {
    authorFullName: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "authorFullName" },
    topic_title: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "topic_title" },
    message: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "message" },
    topic_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "topic_link" },
    unsubscribe_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "unsubscribe_link" },
  },
};
