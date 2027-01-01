import type { SupportedLanguages } from "@repo/shared";

export interface ReportHeaders {
  studentName: string;
  groupName: string;
  courseName: string;
  lessonCount: string;
  completedLessons: string;
  progressPercentage: string;
  quizResults: string;
}

export const REPORT_HEADERS: Record<SupportedLanguages, ReportHeaders> = {
  fa: {
    studentName: "نام",
    groupName: "گروه‌ها",
    courseName: "نام دوره",
    lessonCount: "تعداد درس‌ها",
    completedLessons: "درس‌های تکمیل‌شده",
    progressPercentage: "پیشرفت (٪)",
    quizResults: "نتیجهٔ آخرین تلاش آزمون (٪)",
  },
  en: {
    studentName: "Name",
    groupName: "Groups",
    courseName: "Course Name",
    lessonCount: "Lesson Count",
    completedLessons: "Completed Lessons",
    progressPercentage: "Progress (%)",
    quizResults: "Latest Quiz Attempt Results (%)",
  },
};
