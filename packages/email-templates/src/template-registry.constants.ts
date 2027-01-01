import { EMAIL_TEMPLATE_EVENTS, type LocalizedEmailValue } from "./template-registry.types";

export const EMAIL_TEMPLATE_NAMES: Record<
  keyof typeof EMAIL_TEMPLATE_EVENTS,
  LocalizedEmailValue<string>
> = {
  WELCOME: {
    fa: "خوش آمدید",
    en: "Welcome",
  },
  PASSWORD_RECOVERY: {
    fa: "بازیابی رمز عبور",
    en: "Password recovery",
  },
  PASSWORD_REMINDER: {
    fa: "یادآوری تعیین رمز عبور",
    en: "Password creation reminder",
  },
  USER_INVITE: {
    fa: "دعوت کاربر",
    en: "User invitation",
  },
  USER_FIRST_LOGIN: {
    fa: "اولین ورود",
    en: "First login",
  },
  USER_ASSIGNED_TO_COURSE: {
    fa: "تخصیص دوره",
    en: "Course assignment",
  },
  USER_SHORT_INACTIVITY: {
    fa: "یادآوری پس از وقفهٔ کوتاه",
    en: "Short inactivity reminder",
  },
  USER_LONG_INACTIVITY: {
    fa: "یادآوری پس از وقفهٔ طولانی",
    en: "Long inactivity reminder",
  },
  USER_FINISHED_CHAPTER: {
    fa: "تکمیل فصل",
    en: "Chapter completion",
  },
  USER_FINISHED_COURSE: {
    fa: "تکمیل دوره",
    en: "Course completion",
  },
  CERTIFICATE_EXPIRATION_WARNING: {
    fa: "هشدار انقضای گواهی",
    en: "Certificate expiration warning",
  },
  CERTIFICATE_EXPIRED: {
    fa: "انقضای گواهی",
    en: "Certificate expired",
  },
  ADMIN_NEW_USER: {
    fa: "اعلان کاربر جدید",
    en: "New user notification",
  },
  ADMIN_FINISHED_COURSE: {
    fa: "اعلان تکمیل دوره برای مدیر",
    en: "Admin course completion notification",
  },
  ADMIN_OVERDUE_COURSES: {
    fa: "اعلان دوره‌های مهلت‌گذشته",
    en: "Overdue courses notification",
  },
  ADMIN_COURSE_DUE_DATES_AT_RISK: {
    fa: "هشدار نزدیک شدن مهلت دوره‌ها",
    en: "Course due dates at risk",
  },
  COURSE_DUE_DATE_REMINDER: {
    fa: "یادآوری مهلت دوره",
    en: "Course due-date reminder",
  },
  MAGIC_LINK: {
    fa: "پیوند ورود",
    en: "Magic link",
  },
  COURSE_CHAT_MENTION: {
    fa: "اشاره به کاربر در گفت‌وگوی دوره",
    en: "Course chat mention",
  },
  ANNOUNCEMENT: {
    fa: "اطلاعیه",
    en: "Announcement",
  },
  LIVE_TRAINING_STARTED: {
    fa: "شروع کلاس آنلاین",
    en: "Live training started",
  },
  LIVE_TRAINING_REMINDER: {
    fa: "یادآوری کلاس آنلاین",
    en: "Live training reminder",
  },
  LIVE_TRAINING_ENDED: {
    fa: "پایان کلاس آنلاین",
    en: "Live training ended",
  },
  QUIZ_ATTEMPT_GRADED: {
    fa: "تصحیح آزمون",
    en: "Quiz graded",
  },
  QUIZ_GRADING_DIGEST: {
    fa: "پاسخ‌های در انتظار بررسی",
    en: "Answers waiting for review",
  },
  FORUM_MENTION: {
    fa: "اشاره به کاربر در انجمن",
    en: "Forum mention",
  },
  DISCUSSION_REPLY: {
    fa: "پاسخ‌های جدید در گفت‌وگو",
    en: "New replies in a discussion",
  },
  TENANT_USER_CAPACITY: {
    fa: "هشدار ظرفیت کاربران",
    en: "User capacity alert",
  },
  NEW_PUBLIC_COURSE: {
    fa: "دورهٔ عمومی جدید",
    en: "New public course",
  },
};
