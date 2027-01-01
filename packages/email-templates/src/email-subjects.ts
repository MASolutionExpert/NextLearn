import { SUPPORTED_LANGUAGES, type SupportedLanguages } from "@repo/shared";

import type { EmailSubjectKey } from "./email-subjects.types";

export const EMAIL_SUBJECTS_TRANSLATIONS = {
  welcomeEmail: {
    fa: "به سامانه خوش آمدید!",
    en: "Welcome to our platform!",
  },
  passwordRecoveryEmail: {
    fa: "بازیابی رمز عبور",
    en: "Password recovery",
  },
  passwordReminderEmail: {
    fa: "یادآوری تکمیل حساب کاربری",
    en: "Account creation reminder",
  },
  userInviteEmail: {
    fa: "دعوت به سامانه",
    en: "You're invited to the platform!",
  },
  userFirstLoginEmail: {
    fa: "اولین ورود",
    en: "First login!",
  },
  userCourseAssignmentEmail: {
    fa: "دورهٔ جدید – {{courseName}}",
    en: "New course - {{courseName}}",
  },
  userShortInactivityEmail: {
    fa: "ادامهٔ دورهٔ {{courseName}}",
    en: "Continue your course - {{courseName}}",
  },
  userShortInactivityPlatformEmail: {
    fa: "یادگیری را ادامه دهید",
    en: "Continue your journey on the platform",
  },
  userLongInactivityEmail: {
    fa: "بازگشت به دوره‌های شما",
    en: "Come back to your courses",
  },
  userChapterFinishedEmail: {
    fa: "پایان فصل – {{chapterName}}",
    en: "Module completed - {{chapterName}}",
  },
  userCourseFinishedEmail: {
    fa: "پایان دوره – {{courseName}}",
    en: "Course completed - {{courseName}}",
  },
  certificateExpirationWarningEmail: {
    fa: "نزدیک شدن انقضای گواهی – {{courseName}}",
    en: "Certificate expires soon - {{courseName}}",
  },
  certificateExpiredEmail: {
    fa: "بازنشانی گواهی – {{courseName}}",
    en: "Certificate reset - {{courseName}}",
  },
  adminNewUserEmail: {
    fa: "کاربر جدیدی ثبت‌نام کرد",
    en: "A new user has registered on your platform",
  },
  adminCourseFinishedEmail: {
    fa: "یک کاربر دوره‌ای را به پایان رساند",
    en: "A user has completed a course on your platform",
  },
  adminOverdueCoursesEmail: {
    fa: "اعلان دوره‌های مهلت‌گذشته",
    en: "Overdue courses notification",
  },
  adminCourseDueDatesAtRiskEmail: {
    fa: "مهلت دوره‌ها رو به پایان است",
    en: "Course due dates are approaching",
  },
  courseDueDateReminderEmail: {
    fa: "پایان مهلت دوره نزدیک است – {{courseName}}",
    en: "Course deadline approaching - {{courseName}}",
  },
  magicLinkEmail: {
    fa: "پیوند ورود",
    en: "Login link",
  },
  courseChatMentionEmail: {
    fa: "در {{courseName}} از شما نام برده شد",
    en: "You were mentioned in {{courseName}}",
  },
  quizAttemptGradedEmail: {
    fa: "آزمون شما تصحیح شد – {{lessonName}}",
    en: "Your quiz has been graded - {{lessonName}}",
  },
  quizGradingDigestEmail: {
    fa: "پاسخ‌های جدید در انتظار بررسی هستند",
    en: "New answers are waiting for review",
  },
  forumMentionEmail: {
    fa: "در {{topicTitle}} از شما نام برده شد",
    en: "You were mentioned in {{topicTitle}}",
  },
  discussionReplyEmail: {
    fa: "پاسخ‌های جدید در {{discussionName}}",
    en: "New replies in {{discussionName}}",
  },
  tenantUserCapacityEmail: {
    fa: "{{capacityTitle}}",
    en: "{{capacityTitle}}",
  },
  newPublicCourseEmail: {
    fa: "دورهٔ جدید – {{courseName}}",
    en: "New course available - {{courseName}}",
  },
} as const;

export const getEmailSubject = (
  key: EmailSubjectKey,
  language: SupportedLanguages,
  replacements: Record<string, string> = {},
) => {
  const translations = EMAIL_SUBJECTS_TRANSLATIONS[key];
  const template: string = translations[language] ?? translations[SUPPORTED_LANGUAGES.EN];

  return Object.entries(replacements).reduce((result, [token, value]) => {
    return result.replace(new RegExp(`{{${token}}}`, "g"), value);
  }, template);
};
