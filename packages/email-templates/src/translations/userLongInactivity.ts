import { SupportedLanguages } from "@repo/shared";
import { EmailContent } from "types";

export const getUserLongInactivityEmailTranslations = (
  language: SupportedLanguages,
  courseName?: string,
) => {
  const activityContext: Record<SupportedLanguages, string> = {
    fa: courseName ? `در دورهٔ ${courseName}` : "در سامانه",
    en: courseName ? `in ${courseName}` : "on platform",
  };

  const emailContent: Record<SupportedLanguages, EmailContent> = {
    fa: {
      heading: "زمان ادامهٔ دوره رسیده است",
      paragraphs: [
        "ادامهٔ یادگیری",
        `۳۰ روز از آخرین فعالیت شما ${activityContext.fa} گذشته است. با ادامهٔ یادگیری، دوره را به‌موقع تمام کنید.`,
      ],
      buttonText: "ادامهٔ دوره",
    },
    en: {
      heading: "Time to resume your course",
      paragraphs: [
        "Continue learning 📚",
        `It's been 30 days since your last activity ${activityContext.en}. Resuming now will help you finish on time.`,
      ],
      buttonText: "RESUME COURSE",
    },
  };

  return emailContent[language];
};
