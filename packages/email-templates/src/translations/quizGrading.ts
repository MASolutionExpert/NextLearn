import { SupportedLanguages } from "@repo/shared";
import { EmailContent } from "types";

export const getQuizAttemptGradedEmailTranslations = (
  language: SupportedLanguages,
  lessonName: string,
  courseName: string,
  score: string,
) => {
  const emailContent: Record<SupportedLanguages, EmailContent> = {
    fa: {
      heading: "آزمون شما تصحیح شد",
      paragraphs: [
        `بازبین پاسخ‌های شما را در ${lessonName} (${courseName}) تصحیح کرد.`,
        `نمرهٔ شما ${score}٪ است.`,
      ],
      buttonText: "مشاهدهٔ نتایج",
    },
    en: {
      heading: "Your quiz has been graded",
      paragraphs: [
        `A reviewer has graded your answers in ${lessonName} (${courseName}).`,
        `Your score: ${score}%.`,
      ],
      buttonText: "VIEW RESULTS",
    },
  };

  return emailContent[language];
};

export const getQuizGradingDigestEmailTranslations = (
  language: SupportedLanguages,
  newAnswersCount: string,
  pendingAnswersCount: string,
) => {
  const emailContent: Record<SupportedLanguages, EmailContent> = {
    fa: {
      heading: "پاسخ‌های در انتظار بررسی",
      paragraphs: [
        `تعداد پاسخ‌های جدید در ۲۴ ساعت گذشته – ${newAnswersCount}`,
        `کل پاسخ‌های در انتظار تصحیح – ${pendingAnswersCount}`,
      ],
      buttonText: "مشاهدهٔ صف تصحیح",
    },
    en: {
      heading: "Answers waiting for review",
      paragraphs: [
        `New answers submitted in the last 24 hours: ${newAnswersCount}.`,
        `All answers waiting in the grading queue: ${pendingAnswersCount}.`,
      ],
      buttonText: "OPEN GRADING QUEUE",
    },
  };

  return emailContent[language];
};
