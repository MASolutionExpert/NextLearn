import { SupportedLanguages } from "@repo/shared";
import { EmailContent } from "types";

export const getUserAssignedToCourseEmailTranslations = (
  language: SupportedLanguages,
  courseName: string,
  formatedCourseDueDate: string | null,
) => {
  const enMandatoryCourseParagraph = formatedCourseDueDate
    ? `This course is mandatory and must be completed by ${formatedCourseDueDate}.`
    : undefined;
  const plMandatoryCourseParagraph = formatedCourseDueDate
    ? `Ten kurs jest obowiązkowy i musi zostać ukończony do ${formatedCourseDueDate}.`
    : undefined;
  const deMandatoryCourseParagraph = formatedCourseDueDate
    ? `Dieser Kurs ist verpflichtend und muss bis zum ${formatedCourseDueDate} abgeschlossen werden.`
    : undefined;
  const ltMandatoryCourseParagraph = formatedCourseDueDate
    ? `Šis kursas yra privalomas ir turi būti baigtas iki ${formatedCourseDueDate}.`
    : undefined;
  const czMandatoryCourseParagraph = formatedCourseDueDate
    ? `Tento kurz je povinný a musí být dokončen do ${formatedCourseDueDate}.`
    : undefined;
  const esMandatoryCourseParagraph = formatedCourseDueDate
    ? `Este curso es obligatorio y debe completarse antes del ${formatedCourseDueDate}.`
    : undefined;
  const frMandatoryCourseParagraph = formatedCourseDueDate
    ? `Ce cours est obligatoire et doit être terminé avant le ${formatedCourseDueDate}.`
    : undefined;

  const emailContent: Record<SupportedLanguages, EmailContent> = {
    fa: {
      heading: "دورهٔ جدید",
      paragraphs: [
        "در دوره ثبت‌نام شدید",
        `اکنون از حساب خود به ${courseName} دسترسی دارید.`,
        enMandatoryCourseParagraph,
      ].filter(Boolean) as string[],
      buttonText: "دوره‌های من",
    },
    en: {
      heading: "New course",
      paragraphs: [
        "You've been enrolled 🎓",
        `You now have access to ${courseName}. It's available in your account.`,
        enMandatoryCourseParagraph,
      ].filter(Boolean) as string[],
      buttonText: "MY COURSES",
    },
  };

  return emailContent[language];
};
