import { SUPPORTED_LANGUAGES } from "@repo/shared";

// Only send locales accepted by the installed Luma authoring SDK.
const { EN, PL, DE, LT, CS, ES, FR } = SUPPORTED_LANGUAGES;
export const AUTHORING_LANGUAGES = { EN, PL, DE, LT, CS, ES, FR } as const;
