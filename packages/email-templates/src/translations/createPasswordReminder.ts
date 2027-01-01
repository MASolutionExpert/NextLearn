import { SupportedLanguages } from "@repo/shared";
import { EmailContent } from "types";

export const getCreatePasswordReminderEmailTranslations = (language: SupportedLanguages) => {
  const emailContent: Record<SupportedLanguages, EmailContent> = {
    fa: {
      heading: "یادآوری",
      paragraphs: ["حساب شما هنوز فعال نشده است.", "برای تکمیل حساب، رمز عبور خود را تعیین کنید."],
      buttonText: "تعیین رمز عبور",
    },
    en: {
      heading: "Reminder",
      paragraphs: [
        "This is a friendly reminder that your account is not yet fully set up. 🔒",
        "To complete your account setup, please create your password by clicking the button below. If you have already created your password, please disregard this reminder.",
      ],
      buttonText: "CREATE PASSWORD",
    },
  };

  return emailContent[language];
};
