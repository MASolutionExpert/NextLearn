import { SUPPORTED_LANGUAGES } from "@repo/shared";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import { useLanguageStore } from "./app/modules/Dashboard/Settings/Language/LanguageStore";
import { isSupportedLanguage } from "@repo/shared";

const stored = useLanguageStore.getState().language;
const dictionaries = import.meta.glob<{ default: Record<string, unknown> }>(
  "./app/locales/*/translation.json",
);

// eslint-disable-next-line import/no-named-as-default-member
i18n
  .use(initReactI18next)
  .use<import("i18next").BackendModule>({
    type: "backend",
    init() {},
    read(language, namespace, callback) {
      const load = dictionaries[`./app/locales/${language}/${namespace}.json`];
      if (!load) return callback(null, {});
      load().then(
        (dictionary) => callback(null, dictionary.default),
        (error) => callback(error, false),
      );
    },
  })
  .init({
    partialBundledLanguages: true,
    supportedLngs: Object.values(SUPPORTED_LANGUAGES),
    fallbackLng: false,
    lng: import.meta.env.VITE_E2E === "true" ? "en" : isSupportedLanguage(stored) ? stored : "fa",
    ns: ["translation"],
    defaultNS: "translation",
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;
