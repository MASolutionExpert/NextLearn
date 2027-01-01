import { SupportedLanguages } from "@repo/shared";
import { EmailContent } from "types";

export const getNewUserEmailTranslations = (language: SupportedLanguages, userName: string) => {
  const emailContent: Record<SupportedLanguages, EmailContent> = {
    fa: {
      heading: "پروفایل کاربر جدید",
      paragraphs: ["سلام!", `${userName} عضو شد. پروفایل او را بررسی و دوره‌هایش را تعیین کنید.`],
      buttonText: "مشاهدهٔ پروفایل",
    },
    en: {
      heading: "New user profile",
      paragraphs: ["Hello! 🧑‍💻", `${userName} has joined. Review the profile and assign courses.`],
      buttonText: "OPEN PROFILE",
    },
  };

  return emailContent[language];
};
