import type { SupportedLanguages } from "@repo/shared";

// shortcut: a fixed 24 h window matching the daily cron, upgrade to a stored "last digest" mark
// if the schedule ever becomes configurable.
export const QUIZ_GRADING_DIGEST_WINDOW_HOURS = 24;

export const QUIZ_GRADED_ANNOUNCEMENT_TITLES: Record<SupportedLanguages, string> = {
  fa: "آزمون شما تصحیح شد",
  en: "Your quiz has been graded",
};

export const QUIZ_GRADED_ANNOUNCEMENT_CONTENTS: Record<
  SupportedLanguages,
  (lessonLink: string, courseName: string, score: number) => string
> = {
  fa: (lessonLink, courseName, score) =>
    `بازبین پاسخ‌های شما را در ${lessonLink} (${courseName}) تصحیح کرد. نمرهٔ شما ${score}٪ است.`,
  en: (lessonLink, courseName, score) =>
    `A reviewer has graded your answers in ${lessonLink} (${courseName}). Your score: ${score}%.`,
};
