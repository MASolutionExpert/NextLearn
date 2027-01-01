import { SupportedLanguages } from "@repo/shared";
import { EmailContent } from "types";

export const getCertificateExpirationWarningEmailTranslations = (
  language: SupportedLanguages,
  courseName: string,
  expiresAt: string,
) => {
  const emailContent: Record<SupportedLanguages, EmailContent> = {
    fa: {
      heading: "اعتبار گواهی به‌زودی پایان می‌یابد",
      paragraphs: [
        `اعتبار گواهی دورهٔ ${courseName} در ${expiresAt} پایان می‌یابد.`,
        "پس از انقضا، پیشرفت شما در این دوره بازنشانی می‌شود.",
      ],
      buttonText: "ورود به دوره",
    },
    en: {
      heading: "Certificate expires soon",
      paragraphs: [
        `Your certificate for ${courseName} expires on ${expiresAt}.`,
        "After expiry, your course progress will reset and you will need to complete the course again to receive a new certificate.",
      ],
      buttonText: "OPEN COURSE",
    },
  };

  return emailContent[language];
};
