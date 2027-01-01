import { SupportedLanguages } from "@repo/shared";
import { EmailContent } from "types";

export const getUserFinishedCourseEmailTranslations = (
  language: SupportedLanguages,
  courseName: string,
  hasCertificate: boolean,
) => {
  const emailContent: Record<SupportedLanguages, EmailContent> = {
    fa: {
      heading: "دوره تکمیل شد",
      paragraphs: [
        "تبریک!",
        `دورهٔ ${courseName} را تکمیل کردید. ${hasCertificate ? "گواهی شما آمادهٔ دانلود است. مراحل پیشنهادی بعدی را بررسی کنید." : ""}`,
      ],
      buttonText: hasCertificate ? "دانلود گواهی" : "ادامهٔ یادگیری",
    },
    en: {
      heading: "Course completed",
      paragraphs: [
        "Congratulations! 🏁",
        `You've completed ${courseName}. ${hasCertificate ? "Your certificate is ready to download; check the recommended next steps." : ""}`,
      ],
      buttonText: hasCertificate ? "DOWNLOAD CERTIFICATE" : "CONTINUE LEARNING",
    },
  };

  return emailContent[language];
};
