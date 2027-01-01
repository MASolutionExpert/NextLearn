import { SupportedLanguages } from "@repo/shared";
import { EmailContent, EmailContentLink } from "types";

const UNSUBSCRIBE_LINK_TEXTS: Record<
  SupportedLanguages,
  { mentions: string; replies: string; thread: string }
> = {
  fa: {
    mentions: "لغو ایمیل‌های اشاره به نام من",
    replies: "لغو ایمیل‌های پاسخ‌ها",
    thread: "توقف پیگیری این گفت‌وگو",
  },
  en: {
    mentions: "Turn off emails about mentions",
    replies: "Turn off emails about replies",
    thread: "Stop following this discussion",
  },
};

export const getMentionUnsubscribeEmailLinks = (
  language: SupportedLanguages,
  unsubscribeUrl: string,
): EmailContentLink[] => [{ text: UNSUBSCRIBE_LINK_TEXTS[language].mentions, url: unsubscribeUrl }];

export const getReplyUnsubscribeEmailLinks = (
  language: SupportedLanguages,
  unfollowUrl: string,
  unsubscribeUrl: string,
): EmailContentLink[] => [
  { text: UNSUBSCRIBE_LINK_TEXTS[language].thread, url: unfollowUrl },
  { text: UNSUBSCRIBE_LINK_TEXTS[language].replies, url: unsubscribeUrl },
];

export const getForumMentionEmailTranslations = (
  language: SupportedLanguages,
  authorFullName: string,
  topicTitle: string,
  message: string,
) => {
  const emailContent: Record<SupportedLanguages, EmailContent> = {
    fa: {
      heading: "در انجمن از شما نام برده شد",
      paragraphs: [`${authorFullName} در موضوع «${topicTitle}» از شما نام برد.`, message],
      buttonText: "مشاهدهٔ موضوع",
    },
    en: {
      heading: "You were mentioned on the forum",
      paragraphs: [`${authorFullName} mentioned you in the topic "${topicTitle}":`, message],
      buttonText: "OPEN TOPIC",
    },
  };

  return emailContent[language];
};

export const getDiscussionReplyEmailTranslations = (
  language: SupportedLanguages,
  discussionName: string,
  replyCount: string,
  replyAuthors: string,
  latestReply: string,
) => {
  const emailContent: Record<SupportedLanguages, EmailContent> = {
    fa: {
      heading: "پاسخ‌های جدید در گفت‌وگوی شما",
      paragraphs: [
        `گفت‌وگو – ${discussionName}`,
        `تعداد پاسخ‌های جدید ${replyCount} از ${replyAuthors}`,
        `آخرین پاسخ – ${latestReply}`,
      ],
      buttonText: "مشاهدهٔ گفت‌وگو",
    },
    en: {
      heading: "New replies in a discussion you take part in",
      paragraphs: [
        `Discussion: ${discussionName}.`,
        `New replies: ${replyCount}. From: ${replyAuthors}.`,
        `Latest reply: ${latestReply}`,
      ],
      buttonText: "OPEN DISCUSSION",
    },
  };

  return emailContent[language];
};
