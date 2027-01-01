import { isSupportedLanguage, SUPPORTED_LANGUAGES, type SupportedLanguages } from "@repo/shared";
import videojs from "video.js";
import fa from "video.js/dist/lang/fa.json";

const VIDEO_JS_DICTIONARIES: Partial<Record<SupportedLanguages, Record<string, string>>> = {
  [SUPPORTED_LANGUAGES.FA]: fa,
};

/** Registers the Video.js dictionary for the UI language and returns the language code to pass to the player. */
export function resolveVideoJsLanguage(language: string): string {
  const dictionary = isSupportedLanguage(language) ? VIDEO_JS_DICTIONARIES[language] : undefined;

  if (!dictionary) return SUPPORTED_LANGUAGES.EN;

  videojs.addLanguage(language, dictionary);

  return language;
}
