import { SupportedLanguages } from "@repo/shared";
import { EmailContent } from "types";

export const getUserInviteEmailTranslations = (
  language: SupportedLanguages,
  invitedByUserName: string,
) => {
  const emailContent: Record<SupportedLanguages, EmailContent> = {
    fa: {
      heading: "دعوت‌نامه",
      paragraphs: [
        "سلام!",
        `${invitedByUserName} شما را به سامانهٔ آموزشی دعوت کرده است. برای شروع روی دکمهٔ زیر بزنید.`,
      ],
      buttonText: "پیوستن به سامانه",
    },
    en: {
      heading: "You're invited",
      paragraphs: [
        "Hello there 👋",
        `You've been invited to the e-learning platform by ${invitedByUserName}. Click the button below to start improving your skills.`,
      ],
      buttonText: "JOIN NOW",
    },
  };

  return emailContent[language];
};
