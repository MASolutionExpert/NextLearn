import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const discussionReplyAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.DISCUSSION_REPLY,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "پاسخ های جدید در یک بحث",
    [SUPPORTED_LANGUAGES.EN]: "New replies in a discussion",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]:
      "نسبت به شرکت کنندگان یک موضوع بحث دوره یا یک موضوع انجمن در مورد پاسخ های جدید، گروه به یک ایمیل.",
    [SUPPORTED_LANGUAGES.EN]:
      "Sent to the participants of a course discussion thread or a forum topic about new replies, grouped into one email.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.DISCUSSION_REPLY,
  mappings: {
    discussion_name: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "discussion_name" },
    reply_count: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "reply_count" },
    reply_authors: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "reply_authors" },
    latest_reply: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "latest_reply" },
    discussion_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "discussion_link" },
    unfollow_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "unfollow_link" },
    unsubscribe_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "unsubscribe_link" },
  },
};
