import type { SupportedLanguages } from "@repo/shared";
import type { IconName } from "~/types/shared";

export type LanguageOption = {
  key: SupportedLanguages;
  iconName: IconName;
  translationKey: string;
};

export const languageOptions: LanguageOption[] = [
  { key: "en", iconName: "GB", translationKey: "changeUserLanguageView.options.english" },
  { key: "fa", iconName: "IR", translationKey: "changeUserLanguageView.options.persian" },
];
