import { SupportedLanguages } from "@repo/shared";
import { EmailContent } from "types";

export const getFinishedCourseEmailTranslations = (
  language: SupportedLanguages,
  userName: string,
  courseName: string,
) => {
  const emailContent: Record<SupportedLanguages, EmailContent> = {
    fa: {
      heading: "دانشجو دوره را به پایان رساند",
      paragraphs: [
        "سلام!",
        `${userName} دورهٔ ${courseName} را به پایان رساند. پیشرفت او را بررسی کنید.`,
      ],
      buttonText: "مشاهدهٔ پیشرفت",
    },
    en: {
      heading: "User finished the course",
      paragraphs: ["Hello! 🧑‍💻", `${userName} completed ${courseName}. Review their progress.`],
      buttonText: "VIEW PROGRESS",
    },
  };

  return emailContent[language];
};
