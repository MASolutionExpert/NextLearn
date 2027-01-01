import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const quizAttemptGradedAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.QUIZ_ATTEMPT_GRADED,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "درجه بندی مقدماتی",
    [SUPPORTED_LANGUAGES.EN]: "Quiz graded",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]:
      "هنگامی که یک بررسی کننده پاسخ های آزمون یک یادگیرنده را نشان می دهد.",
    [SUPPORTED_LANGUAGES.EN]: "Sent when a reviewer grades a learner's quiz answers.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.QUIZ_ATTEMPT_GRADED,
  mappings: {
    course_name: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "course_name" },
    lesson_name: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "lesson_name" },
    score: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "score" },
    lesson_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "lesson_link" },
  },
};
