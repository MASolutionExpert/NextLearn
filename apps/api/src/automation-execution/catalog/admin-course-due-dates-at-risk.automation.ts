import {
  AUTOMATION_EVENT_KINDS,
  AUTOMATION_MAPPING_TYPES,
  BUILT_IN_EMAIL_TEMPLATE_KEYS,
  SUPPORTED_LANGUAGES,
} from "@repo/shared";

import type { BuiltInAutomationDefinition } from "../automation-execution.types";

export const adminCourseDueDatesAtRiskAutomation: BuiltInAutomationDefinition = {
  eventKind: AUTOMATION_EVENT_KINDS.ADMIN_COURSE_DUE_DATES_AT_RISK,
  name: {
    [SUPPORTED_LANGUAGES.FA]: "تاریخ های دوره در معرض خطر",
    [SUPPORTED_LANGUAGES.EN]: "Course due dates at risk",
  },
  description: {
    [SUPPORTED_LANGUAGES.FA]:
      "به مدیران یک بار در هر تاریخ، پنج روز قبل از آن، نامگذاری دوره‌هایی که زبان آموزان هنوز به پایان نرسیده اند.",
    [SUPPORTED_LANGUAGES.EN]:
      "Sent to administrators once per due date, five days before it, naming the courses that learners have not finished yet.",
  },
  templateKey: BUILT_IN_EMAIL_TEMPLATE_KEYS.ADMIN_COURSE_DUE_DATES_AT_RISK,
  mappings: {
    at_risk_courses_summary: {
      type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD,
      field: "at_risk_courses_summary",
    },
    at_risk_learners_count: {
      type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD,
      field: "at_risk_learners_count",
    },
    at_risk_courses_count: {
      type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD,
      field: "at_risk_courses_count",
    },
    report_link: { type: AUTOMATION_MAPPING_TYPES.EVENT_FIELD, field: "report_link" },
  },
};
