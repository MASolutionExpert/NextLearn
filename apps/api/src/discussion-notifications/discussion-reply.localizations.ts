import type { SupportedLanguages } from "@repo/shared";

export function getLocalizedDiscussionReplyTitleAnnouncement(
  replyingUserFullName: string,
): Record<SupportedLanguages, string> {
  return {
    fa: `${replyingUserFullName} در یک بحث که در آن شرکت می کنید`,
    en: `${replyingUserFullName} replied in a discussion you take part in`,
  };
}
