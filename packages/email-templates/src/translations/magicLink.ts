import { SupportedLanguages } from "@repo/shared";
import { EmailContent } from "types";

export const getMagicLinkEmailTranslations = (language: SupportedLanguages) => {
  const emailContent: Record<SupportedLanguages, EmailContent> = {
    fa: {
      heading: "پیوند ورود",
      paragraphs: ["برای ورود به حساب خود روی دکمهٔ زیر بزنید."],
      buttonText: "ورود به حساب",
    },
    en: {
      heading: "Login Link",
      paragraphs: [
        "You have received a login link to your account. Click the button below to open it.",
      ],
      buttonText: "OPEN LOGIN LINK",
    },
  };

  return emailContent[language];
};
