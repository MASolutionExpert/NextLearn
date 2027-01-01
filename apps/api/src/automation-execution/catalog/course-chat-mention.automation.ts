import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const courseChatMentionAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.COURSE_CHAT_MENTION,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "نام انگلیسی: Course chat",
    [SUPPORTED_LANGUAGES.EN]: "Course chat mention",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]: "زمانی که یک یادگیرنده در چت البته ذکر شده است.",
    [SUPPORTED_LANGUAGES.EN]: "Sent when a learner is mentioned in course chat.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.COURSE_CHAT_MENTION,
  mappings: {
    course_name: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "course_name" },
    message: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "message" },
    course_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "course_link" },
    unsubscribe_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "unsubscribe_link" },
  },
};
