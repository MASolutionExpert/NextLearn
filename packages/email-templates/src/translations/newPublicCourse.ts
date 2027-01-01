import { SupportedLanguages } from "@repo/shared";
import { EmailContent } from "types";

export const getNewPublicCourseEmailTranslations = (
  language: SupportedLanguages,
  courseName: string,
) => {
  const emailContent: Record<SupportedLanguages, EmailContent> = {
    fa: {
      heading: "دورهٔ جدید در دسترس است",
      paragraphs: [
        `دورهٔ ${courseName} منتشر شده و در دسترس همه است.`,
        "هر زمان آماده بودید، یادگیری را شروع کنید.",
      ],
      buttonText: "مشاهدهٔ دوره",
    },
    en: {
      heading: "New course available",
      paragraphs: [
        `${courseName} has just been published and is open to everyone.`,
        "Take a look and start learning whenever you're ready.",
      ],
      buttonText: "VIEW COURSE",
    },
  };

  return emailContent[language];
};
