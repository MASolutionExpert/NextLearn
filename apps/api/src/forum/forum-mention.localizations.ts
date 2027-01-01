import { escape } from "lodash";

import type { SupportedLanguages } from "@repo/shared";

export function getLocalizedForumMentionContentAnnouncement(
  topicTitle: string,
): Record<SupportedLanguages, string> {
  const title = escape(topicTitle);

  return {
    fa: `در موضوع «${title}»`,
    en: `In the forum topic "${title}"`,
  };
}
