import { addDays, startOfDay } from "date-fns";
import { faDay, faMonth, solarGrid, solarParts } from "~/utils/persianCalendar";

// FullCalendar splits custom day grids into rows only when the interval consists
// of whole weeks. The seventh day is always inside the requested solar month.
export const solarView = {
  type: "dayGrid",
  visibleRange: (date: Date) => {
    const range = solarGrid(date);
    return { start: range.start, end: startOfDay(addDays(range.end, 1)) };
  },
  titleFormat: ({ date }: { date: { marker: Date } }) => {
    const d = date.marker;
    return faMonth.format(new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 6));
  },
  dayCellContent: ({ date }: { date: Date }) => faDay.format(date),
  dayCellClassNames: ({ date, view }: { date: Date; view: { currentStart: Date } }) =>
    solarParts(date).month === solarParts(addDays(view.currentStart, 6)).month
      ? []
      : ["solar-outside"],
};
