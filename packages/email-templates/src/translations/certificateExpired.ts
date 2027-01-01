import { CERTIFICATE_ARCHIVE_REASONS } from "@repo/shared";
import { EmailContent } from "types";

import type { CertificateArchiveReason, SupportedLanguages } from "@repo/shared";

export const getCertificateExpiredEmailTranslations = (
  language: SupportedLanguages,
  courseName: string,
  reason: CertificateArchiveReason,
) => {
  const isManualReset = reason === CERTIFICATE_ARCHIVE_REASONS.MANUAL_RESET;

  const emailContent: Record<SupportedLanguages, EmailContent> = {
    fa: {
      heading: isManualReset ? "بازنشانی گواهی" : "گواهی تایید شده",
      paragraphs: [
        isManualReset
          ? `مدیر گواهی دورهٔ ${courseName} را بازنشانی کرد.`
          : `گواهی دورهٔ ${courseName} منقضی شد.`,
        "گواهی بایگانی و پیشرفت شما در دوره بازنشانی شد.",
      ],
      buttonText: "ورود به دوره",
    },
    en: {
      heading: isManualReset ? "Certificate reset" : "Certificate expired",
      paragraphs: [
        isManualReset
          ? `Your certificate for ${courseName} has been reset by an administrator.`
          : `Your certificate for ${courseName} has expired.`,
        "The certificate was archived and your course progress was reset. Complete the course again to receive a new certificate.",
      ],
      buttonText: "OPEN COURSE",
    },
  };

  return emailContent[language];
};
