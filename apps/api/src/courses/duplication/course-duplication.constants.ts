import { SUPPORTED_LANGUAGES } from "@repo/shared";

import type { SupportedLanguages } from "@repo/shared";

export const COURSE_DUPLICATION_COPY_SUFFIX: Record<SupportedLanguages, string> = {
  [SUPPORTED_LANGUAGES.FA]: "(Copy)",
  [SUPPORTED_LANGUAGES.EN]: "(Copy)",
};
