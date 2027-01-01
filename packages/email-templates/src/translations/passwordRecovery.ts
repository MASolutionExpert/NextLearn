import { SupportedLanguages } from "@repo/shared";
import { EmailContent } from "types";

export const getPasswordRecoveryEmailTranslations = (
  language: SupportedLanguages,
  name: string,
) => {
  const emailContent: Record<SupportedLanguages, EmailContent> = {
    fa: {
      heading: "بازیابی رمز عبور",
      paragraphs: [
        `سلام ${name}، درخواست بازنشانی رمز عبور شما دریافت شد.`,
        "برای بازنشانی رمز عبور از دکمهٔ زیر استفاده کنید.",
      ],
      buttonText: "بازنشانی رمز عبور",
    },
    en: {
      heading: "Password Recovery",
      paragraphs: [
        `Hey ${name}, you've requested a password reset 🔑`,
        "You can reset your password using the button below.",
      ],
      buttonText: "RESET PASSWORD",
    },
  };

  return emailContent[language];
};
