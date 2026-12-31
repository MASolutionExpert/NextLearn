import { SUPPORTED_LANGUAGES } from "@repo/shared";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import enTranslations from "app/locales/en/translation.json";
import faTranslations from "app/locales/fa/translation.json";
import plTranslations from "app/locales/pl/translation.json";

const dictionaries = import.meta.glob<{ default: Record<string, unknown> }>(
  "./app/locales/{cs,de,es,fr,lt}/translation.json",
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
    fallbackLng: SUPPORTED_LANGUAGES.EN,
    lng: import.meta.env.VITE_E2E === "true" ? "en" : "pl",
    ns: ["translation"],
    defaultNS: "translation",
    interpolation: {
      escapeValue: false,
    },
    resources: {
      en: {
        translation: enTranslations,
      },
      pl: {
        translation: plTranslations,
      },
      fa: { translation: faTranslations },
    },
  });

export default i18n;
