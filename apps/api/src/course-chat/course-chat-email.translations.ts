import type { SupportedLanguages } from "@repo/shared";

export const getCourseChatMentionEmailHeading = (language: SupportedLanguages) =>
  (
    ({
      fa: "در گفت‌وگوی دوره از شما نام برده شد",
      en: "You were mentioned in course chat",
    }) satisfies Record<SupportedLanguages, string>
  )[language];

export const getCourseChatMentionEmailButtonText = (language: SupportedLanguages) =>
  (
    ({
      fa: "باز کردن گفت‌وگوی دوره",
      en: "Open course discussion",
    }) satisfies Record<SupportedLanguages, string>
  )[language];

export const getCourseChatMentionEmailParagraphs = (
  language: SupportedLanguages,
  params: {
    recipientName: string;
    authorName: string;
    courseName: string;
    messageContent: string;
  },
) => {
  const translations = {
    fa: [
      `سلام ${params.recipientName}، ${params.authorName} در ${params.courseName} از شما نام برد.`,
      `"${params.messageContent}"`,
    ],
    en: [
      `Hi ${params.recipientName}, ${params.authorName} mentioned you in ${params.courseName}.`,
      `"${params.messageContent}"`,
    ],
  } satisfies Record<SupportedLanguages, string[]>;

  return translations[language];
};
