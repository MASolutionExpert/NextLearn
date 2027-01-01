import { create } from "zustand";
import { persist } from "zustand/middleware";

import { detectBrowserLanguage, isSupportedLanguage } from "../../../../utils/browser-language";

import type { SupportedLanguages } from "@repo/shared";

type LanguageStore = {
  language: SupportedLanguages;
  setLanguage: (lang: SupportedLanguages) => void;
  initializeLanguage: (applicationLang?: string | null) => SupportedLanguages;
};

function getDefaultLanguage(): SupportedLanguages {
  return detectBrowserLanguage();
}

export const useLanguageStore = create<LanguageStore>()(
  persist(
    (set, get) => ({
      language: getDefaultLanguage(),
      setLanguage: (lang) => set({ language: lang }),
      initializeLanguage: (applicationLang) => {
        const currentState = get();

        if (applicationLang && isSupportedLanguage(applicationLang)) {
          set({ language: applicationLang });
          return applicationLang;
        }

        if (currentState.language && isSupportedLanguage(currentState.language)) {
          return currentState.language;
        }

        const browserLang = detectBrowserLanguage();
        set({ language: browserLang });
        return browserLang;
      },
    }),
    {
      name: "language-storage",
      merge: (stored, current) => {
        const value = (stored as { language?: string } | undefined)?.language;
        return {
          ...current,
          language: value && isSupportedLanguage(value) ? value : current.language,
        };
      },
    },
  ),
);
