import { SupportedLanguages } from "@repo/shared";
import { EmailContent } from "types";

export const getUserFirstLoginEmailTranslations = (language: SupportedLanguages, name: string) => {
  const emailContent: Record<SupportedLanguages, EmailContent> = {
    fa: {
      heading: "خوش آمدید",
      paragraphs: [
        "از همراهی شما خوشحالیم.",
        `${name}، اولین ورود شما موفق بود. دوره‌های خود را بررسی کنید.`,
      ],
      buttonText: "دوره‌های من",
    },
    en: {
      heading: "Welcome",
      paragraphs: [
        "Good to have you here 🙂",
        `Your first sign-in was successful. ${name}, check your assigned courses.`,
      ],
      buttonText: "MY COURSES",
    },
  };

  return emailContent[language];
};
