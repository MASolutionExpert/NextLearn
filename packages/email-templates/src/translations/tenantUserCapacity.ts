import { SupportedLanguages } from "@repo/shared";
import { EmailContent } from "types";

export const getTenantUserCapacityEmailTranslations = (
  language: SupportedLanguages,
  capacityTitle: string,
  capacityMessage: string,
) => {
  const emailContent: Record<SupportedLanguages, EmailContent> = {
    fa: {
      heading: capacityTitle,
      paragraphs: [capacityMessage],
      buttonText: "مدیریت کاربران",
    },
    en: {
      heading: capacityTitle,
      paragraphs: [capacityMessage],
      buttonText: "MANAGE USERS",
    },
  };

  return emailContent[language];
};
