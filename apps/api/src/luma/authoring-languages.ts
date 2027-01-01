import { SUPPORTED_LANGUAGES } from "@repo/shared";

// Only send locales accepted by the installed Luma authoring SDK.
const { EN } = SUPPORTED_LANGUAGES;
export const AUTHORING_LANGUAGES = { EN } as const;
