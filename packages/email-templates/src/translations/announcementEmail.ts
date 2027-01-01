import { EmailContent } from "types";

import type { SupportedLanguages } from "@repo/shared";

export const getAnnouncementEmailTranslations = (
  language: SupportedLanguages,
  title: string,
  content: string,
) => {
  const emailContent: Record<SupportedLanguages, EmailContent> = {
    fa: {
      heading: title,
      paragraphs: [content],
      buttonText: "دیدن اعلان‌ها",
    },
    en: {
      heading: title,
      paragraphs: [content],
      buttonText: "Open notifications",
    },
  };

  return emailContent[language];
};
