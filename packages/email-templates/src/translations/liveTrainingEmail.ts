import type { SupportedLanguages } from "@repo/shared";

export const getLiveTrainingEmailButtonText = (language: SupportedLanguages) => {
  const translations: Record<SupportedLanguages, string> = {
    fa: "ورود به کلاس آنلاین",
    en: "Open Live Training",
  };

  return translations[language];
};
