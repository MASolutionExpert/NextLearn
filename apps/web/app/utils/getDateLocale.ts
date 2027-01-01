import { SUPPORTED_LANGUAGES } from "@repo/shared";
import { enUS, faIR } from "date-fns/locale";
import { match } from "ts-pattern";

export function getDateLocale(language: string) {
  const locale = language.split("-")[0];

  return match(locale)
    .with(SUPPORTED_LANGUAGES.FA, () => faIR)
    .otherwise(() => enUS);
}
