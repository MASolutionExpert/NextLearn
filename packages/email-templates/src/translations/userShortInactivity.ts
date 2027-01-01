import { SupportedLanguages } from "@repo/shared";
import { EmailContent } from "types";

export const getUserShortInactivityEmailTranslations = (
  language: SupportedLanguages,
  courseName?: string,
) => {
  const activityContext: Record<SupportedLanguages, string> = {
    fa: courseName ? `در دورهٔ ${courseName}` : "در سامانه",
    en: courseName ? `in ${courseName}` : "on platform",
  };

  const emailContent: Record<SupportedLanguages, EmailContent> = {
    fa: {
      heading: "یادآوری",
      paragraphs: [
        "یادگیری را از سر بگیرید",
        `۱۴ روز از آخرین فعالیت شما ${activityContext.fa} گذشته است. برای حفظ روند پیشرفت خود ادامه دهید.`,
      ],
      buttonText: courseName ? "ادامهٔ دوره" : "ورود به سامانه",
    },
    en: {
      heading: "Reminder",
      paragraphs: [
        "Resume learning 🔔",
        `14 days since last activity ${activityContext.en}. Continue to keep your progress on track.`,
      ],
      buttonText: courseName ? "CONTINUE COURSE" : "OPEN PLATFORM",
    },
  };

  return emailContent[language];
};
