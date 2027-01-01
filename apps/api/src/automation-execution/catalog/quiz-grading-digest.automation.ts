import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const quizGradingDigestAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.QUIZ_GRADING_DIGEST,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "دانلود بازی Grading Line Digest",
    [SUPPORTED_LANGUAGES.EN]: "Grading queue digest",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]:
      "یک بار در روز برای بررسی کنندگان زمانی که پاسخ های آزمون جدید منتظر درجه بندی هستند.",
    [SUPPORTED_LANGUAGES.EN]:
      "Sent once a day to reviewers when new quiz answers are waiting for grading.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.QUIZ_GRADING_DIGEST,
  mappings: {
    new_answers_count: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "new_answers_count" },
    pending_answers_count: {
      type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD,
      field: "pending_answers_count",
    },
    grading_queue_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "grading_queue_link" },
  },
};
