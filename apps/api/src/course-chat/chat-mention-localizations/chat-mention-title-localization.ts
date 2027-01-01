import type { SupportedLanguages } from "@repo/shared/";

export function getLocalizedUserMentionTitleAnnouncement(mentioningUserFullName: string) {
  const title: Record<SupportedLanguages, string> = {
    fa: `${mentioningUserFullName} از شما نام برد`,
    en: `${mentioningUserFullName} mentioned you`,
  };
  return title;
}
