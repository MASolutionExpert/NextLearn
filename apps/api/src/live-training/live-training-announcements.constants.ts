import { ANNOUNCEMENT_EMAIL_TEMPLATES } from "@repo/shared";

import type { AnnouncementEmailTemplate, SupportedLanguages } from "@repo/shared";

export const LIVE_TRAINING_REMINDER_OFFSET_MINUTES = 15;

export const LIVE_TRAINING_ANNOUNCEMENT_TITLES = {
  [ANNOUNCEMENT_EMAIL_TEMPLATES.LIVE_TRAINING_REMINDER]: {
    fa: "کلاس آنلاین به‌زودی شروع می‌شود",
    en: "Live Training starts soon",
  },
  [ANNOUNCEMENT_EMAIL_TEMPLATES.LIVE_TRAINING_STARTED]: {
    fa: "کلاس آنلاین شروع شد",
    en: "Live Training has started",
  },
  [ANNOUNCEMENT_EMAIL_TEMPLATES.LIVE_TRAINING_ENDED]: {
    fa: "کلاس آنلاین پایان یافت",
    en: "Live Training has ended",
  },
  [ANNOUNCEMENT_EMAIL_TEMPLATES.DEFAULT]: {
    fa: "اعلام",
    en: "Announcement",
  },
} satisfies Record<AnnouncementEmailTemplate, Record<SupportedLanguages, string>>;
