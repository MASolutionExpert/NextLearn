import { format, isValid, parseISO } from "date-fns";

import { getDateLocale } from "./getDateLocale";

export function formatLocalizedDate(
  language: string,
  date: Date | string | number | null | undefined,
  pattern = "dd MMM yyyy, HH:mm",
): string {
  if (date == null) return "—";

  const parsedDate = typeof date === "string" ? parseISO(date) : new Date(date);

  if (!isValid(parsedDate)) return "—";

  if (language?.split("-")[0] === "fa") {
    const withTime = /[Hh]|p/.test(pattern);
    return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
      ...(/^HH:mm/.test(pattern) ? {} : { year: "numeric", month: "long", day: "numeric" }),
      ...(withTime ? { hour: "2-digit", minute: "2-digit", hourCycle: "h23" } : {}),
      ...(pattern.includes("ss") || pattern.includes("pp") ? { second: "2-digit" } : {}),
    }).format(parsedDate);
  }
  return format(parsedDate, pattern, { locale: getDateLocale(language) });
}
