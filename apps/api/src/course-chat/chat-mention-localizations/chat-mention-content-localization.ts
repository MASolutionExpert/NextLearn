import type { SupportedLanguages } from "@repo/shared";

export function getLocalizedUserMentionContentAnnouncement(
  courseNames: Record<SupportedLanguages, string>,
) {
  const content: Record<SupportedLanguages, string> = {
    fa: `در دورهٔ «${courseNames.fa}»`,
    en: `In the course "${courseNames.en}"`,
  };
  return content;
}
