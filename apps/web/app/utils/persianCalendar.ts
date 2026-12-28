import { addDays, startOfDay, startOfWeek, endOfWeek, subDays, format } from "date-fns";
import type { Locale } from "date-fns";

// Calendar boundaries use local civil days. Dates sent to the API stay Gregorian.
const parts = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
  year: "numeric",
  month: "numeric",
  day: "numeric",
});
export const faDay = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric" });
export const faMonth = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  month: "long",
  year: "numeric",
});
export const faDate = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { dateStyle: "long" });
export function displayDate(date: Date, pattern: string, { locale }: { locale: Locale }) {
  return locale.code?.startsWith("fa") ? faDate.format(date) : format(date, pattern, { locale });
}
export function solarParts(date: Date) {
  const values = Object.fromEntries(
    parts.formatToParts(date).map((p) => [p.type, Number(p.value)]),
  );
  return { year: values.year, month: values.month, day: values.day };
}
export function solarStart(date: Date) {
  return subDays(startOfDay(date), solarParts(date).day - 1);
}
export function solarNext(date: Date) {
  return solarStart(addDays(solarStart(date), 32));
}
export function solarPrevious(date: Date) {
  return solarStart(subDays(solarStart(date), 1));
}
export function solarGrid(date: Date) {
  return {
    start: startOfWeek(solarStart(date), { weekStartsOn: 6 }),
    end: endOfWeek(subDays(solarNext(date), 1), { weekStartsOn: 6 }),
  };
}
export function solarMonth(year: number, month: number) {
  // The 10th Gregorian day always lies inside the solar month that started in the preceding month.
  return solarStart(new Date(year + 621, month + 2, 10));
}
