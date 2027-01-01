import i18next from "i18next";
import { initReactI18next } from "react-i18next";

import enTranslations from "app/locales/en/translation.json";
import faTranslations from "app/locales/fa/translation.json";

// eslint-disable-next-line import/no-named-as-default-member
i18next.use(initReactI18next).init({
  lng: "en",
  fallbackLng: "en",
  ns: ["translation"],
  defaultNS: "translation",
  interpolation: {
    escapeValue: false,
  },
  resources: {
    en: { translation: enTranslations },
    fa: { translation: faTranslations },
  },
});

export default i18next;
