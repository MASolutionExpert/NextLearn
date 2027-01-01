import { addDays, eachDayOfInterval, isSameDay, startOfDay } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState, useRef, useLayoutEffect } from "react";
import { dateMatchModifiers } from "react-day-picker";
import { useTranslation } from "react-i18next";

import { cn } from "~/lib/utils";
import {
  faDate,
  faDay,
  solarStart,
  solarNext,
  solarPrevious,
  solarParts,
  solarMonth,
  solarGrid,
} from "~/utils/persianCalendar";

import type { DayPickerProps, Matcher } from "react-day-picker";

const months = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];
const matches = (date: Date, test?: Matcher | Matcher[]) =>
  test !== undefined && dateMatchModifiers(date, Array.isArray(test) ? test : [test]);

export function PersianMonth(
  p: Extract<DayPickerProps, { mode: "single" }> & { getDayTestId?: (day: Date) => string },
) {
  const { t } = useTranslation();
  const today = startOfDay(p.today ?? new Date());
  const min = p.fromDate ?? new Date(p.fromYear ?? 1900, 0, 1);
  const max = p.toDate ?? new Date(p.toYear ?? 2100, 11, 31);
  const [anchor, setAnchor] = useState(p.defaultMonth ?? p.selected ?? today);
  const shown = p.month ?? anchor;
  const bound = (date: Date) => {
    if (date < min) return min;
    return date > max ? max : date;
  };
  const first = solarStart(bound(shown));
  const { year, month } = solarParts(first);
  const next = solarNext(first);
  const days = eachDayOfInterval(solarGrid(first));
  const lower = solarParts(min).year;
  const upper = solarParts(max).year;
  const blocked = (d: Date) => d < min || d > max || matches(d, p.disabled);
  const go = (d: Date) => {
    const bounded = bound(d);
    setAnchor(bounded);
    p.onMonthChange?.(bounded);
  };
  const root = useRef<HTMLDivElement>(null);
  const pending = useRef<Date | undefined>(undefined);
  useLayoutEffect(() => {
    if (pending.current) {
      root.current
        ?.querySelector<HTMLButtonElement>('[data-stamp="' + pending.current.getTime() + '"]')
        ?.focus();
      pending.current = undefined;
    }
  });
  const primary =
    days.find(
      (d) =>
        !blocked(d) &&
        !matches(d, p.hidden) &&
        d >= first &&
        d < next &&
        isSameDay(d, p.selected ?? today),
    ) ?? days.find((d) => !blocked(d) && !matches(d, p.hidden) && d >= first && d < next);
  return (
    <div dir="rtl" ref={root} className={cn("mx-auto w-72 max-w-full p-2 text-sm", p.className)}>
      <div className="flex items-center justify-between gap-1">
        <button
          type="button"
          className="grid size-9 place-items-center rounded focus-visible:ring-2 disabled:opacity-30"
          aria-label={t("solarCalendar.previous")}
          disabled={first <= min}
          onClick={() => go(solarPrevious(first))}
        >
          <ChevronRight size={18} />
        </button>
        <select
          aria-label={t("solarCalendar.month")}
          className="bg-transparent py-1"
          value={month}
          onChange={(e) => go(solarMonth(year, Number(e.target.value)))}
        >
          {months.map((label, i) => {
            const start = solarMonth(year, i + 1);
            return (
              <option key={label} value={i + 1} disabled={start > max || solarNext(start) <= min}>
                {label}
              </option>
            );
          })}
        </select>
        <select
          aria-label={t("solarCalendar.year")}
          className="bg-transparent py-1"
          value={year}
          onChange={(e) => go(solarMonth(Number(e.target.value), month))}
        >
          {Array.from({ length: upper - lower + 1 }, (_, i) => (
            <option key={i} value={lower + i}>
              {(lower + i).toLocaleString("fa-IR", { useGrouping: false })}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="grid size-9 place-items-center rounded focus-visible:ring-2 disabled:opacity-30"
          aria-label={t("solarCalendar.next")}
          disabled={next > max}
          onClick={() => go(next)}
        >
          <ChevronLeft size={18} />
        </button>
      </div>
      <div className="grid grid-cols-7 text-center">
        {["ش", "ی", "د", "س", "چ", "پ", "ج"].map((x) => (
          <span className="py-1 text-xs text-neutral-600" key={x}>
            {x}
          </span>
        ))}
        {days.map((date) => {
          const outside = date < first || date >= next;
          const selected = !!p.selected && isSameDay(date, p.selected);
          const disabled = blocked(date);
          const active = Object.fromEntries(
            Object.entries(p.modifiers ?? {})
              .filter(([, m]) => matches(date, m))
              .map(([k]) => [k, true]),
          );
          const stamp = date.getTime();
          if ((outside && p.showOutsideDays === false) || matches(date, p.hidden))
            return <span key={stamp} />;
          return (
            <button
              key={stamp}
              type="button"
              data-stamp={stamp}
              data-testid={p.getDayTestId?.(date)}
              aria-label={faDate.format(date)}
              aria-pressed={selected}
              aria-current={isSameDay(date, today) ? "date" : undefined}
              disabled={disabled}
              tabIndex={primary === date ? 0 : -1}
              className={cn(
                "relative mx-auto h-8 w-full max-w-8 rounded-full hover:bg-primary-100 disabled:opacity-30 focus-visible:outline-primary-700",
                outside && "text-neutral-400",
                isSameDay(date, today) && "ring-1 ring-inset ring-primary-500",
                selected && "bg-primary-700 text-white hover:bg-primary-800",
                Object.keys(active).length > 0 &&
                  "after:absolute after:bottom-0.5 after:start-1/2 after:size-1 after:rounded-full after:bg-current",
              )}
              onKeyDown={(e) => {
                const delta = (
                  { ArrowLeft: 1, ArrowRight: -1, ArrowUp: -7, ArrowDown: 7 } as Record<
                    string,
                    number
                  >
                )[e.key];
                if (!delta) return;
                e.preventDefault();
                let dest = addDays(date, delta);
                for (
                  let skipped = 0;
                  skipped < 31 &&
                  dest >= min &&
                  dest <= max &&
                  (blocked(dest) || matches(dest, p.hidden));
                  skipped++
                ) {
                  dest = addDays(dest, delta);
                }
                if (blocked(dest) || matches(dest, p.hidden)) return;
                if (dest < first || dest >= next) {
                  pending.current = dest;
                  go(dest);
                } else
                  root.current
                    ?.querySelector<HTMLButtonElement>('[data-stamp="' + dest.getTime() + '"]')
                    ?.focus();
              }}
              onClick={(e) => {
                if (outside) go(date);
                const modifiers: Record<string, true> = {};
                for (const [key, val] of Object.entries({
                  ...active,
                  selected,
                  disabled,
                  outside,
                  today: isSameDay(date, today),
                }))
                  if (val) modifiers[key] = true;
                p.onDayClick?.(date, modifiers, e);
                if (p.required) p.onSelect?.(date, date, modifiers, e);
                else p.onSelect?.(selected ? undefined : date, date, modifiers, e);
              }}
            >
              {faDay.format(date)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
