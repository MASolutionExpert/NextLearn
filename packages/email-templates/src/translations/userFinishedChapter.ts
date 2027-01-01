import { SupportedLanguages } from "@repo/shared";
import { EmailContent } from "types";

export const getUserFinishedChapterEmailTranslations = (
  language: SupportedLanguages,
  chapterName: string,
  courseName: string,
) => {
  const emailContent: Record<SupportedLanguages, EmailContent> = {
    fa: {
      heading: "فصل تکمیل شد",
      paragraphs: [
        "پیشرفت شما ثبت شد",
        `فصل ${chapterName} از دورهٔ ${courseName} را تکمیل کردید. مطالب بعدی آماده است.`,
      ],
      buttonText: "فصل بعدی",
    },
    en: {
      heading: "Chapter completed",
      paragraphs: [
        "Progress updated 🧩",
        `You've finished ${chapterName} in ${courseName}. The next materials are ready.`,
      ],
      buttonText: "NEXT CHAPTER",
    },
  };

  return emailContent[language];
};
