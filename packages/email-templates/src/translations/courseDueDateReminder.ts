import { SupportedLanguages } from "@repo/shared";
import { EmailContent } from "types";

const getDaysLabel = (language: SupportedLanguages, daysBeforeDueDate: number) => {
  const normalizedDaysBeforeDueDate = Number(daysBeforeDueDate);

  if (Number.isNaN(normalizedDaysBeforeDueDate)) {
    const labels: Record<SupportedLanguages, string> = {
      fa: "به‌زودی",
      en: "soon",
    };

    return labels[language];
  }

  if (normalizedDaysBeforeDueDate === 1) {
    const labels: Record<SupportedLanguages, string> = {
      fa: "فردا",
      en: "tomorrow",
    };

    return labels[language];
  }

  if (normalizedDaysBeforeDueDate === 0) {
    const labels: Record<SupportedLanguages, string> = {
      fa: "امروز",
      en: "today",
    };

    return labels[language];
  }

  const labels: Record<SupportedLanguages, string> = {
    fa: `${normalizedDaysBeforeDueDate} روز دیگر`,
    en: `in ${normalizedDaysBeforeDueDate} days`,
  };

  return labels[language];
};

export const getCourseDueDateReminderEmailTranslations = (
  language: SupportedLanguages,
  courseName: string,
  _dueDate: string,
  daysBeforeDueDate: number,
) => {
  const daysLabel = getDaysLabel(language, daysBeforeDueDate);

  const emailContent: Record<SupportedLanguages, EmailContent> = {
    fa: {
      heading: "پایان مهلت دوره نزدیک است",
      paragraphs: [`آخرین مهلت تکمیل دورهٔ «${courseName}» ${daysLabel} است.`],
      buttonText: "ورود به دوره",
    },
    en: {
      heading: "Course deadline approaching",
      paragraphs: [`The deadline to complete course "${courseName}" is ${daysLabel}.`],
      buttonText: "OPEN COURSE",
    },
  };

  return emailContent[language];
};
