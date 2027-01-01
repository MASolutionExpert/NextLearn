import { SupportedLanguages } from "@repo/shared";
import { EmailContent } from "types";

export const getWelcomeEmailTranslations = (language: SupportedLanguages) => {
  const emailContent: Record<SupportedLanguages, EmailContent> = {
    fa: {
      heading: "خوش آمدید",
      paragraphs: ["از همراهی شما خوشحالیم.", "حساب شما ساخته شد. دوره‌های موجود را بررسی کنید."],
      buttonText: "مشاهدهٔ دوره‌ها",
    },
    en: {
      heading: "Welcome",
      paragraphs: [
        "Good to have you here 🙂",
        "Your account has been successfully created. Checkout available courses.",
      ],
      buttonText: "VIEW COURSES",
    },
  };

  return emailContent[language];
};
