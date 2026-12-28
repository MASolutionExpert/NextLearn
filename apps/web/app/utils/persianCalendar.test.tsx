import { fireEvent, render, screen } from "@testing-library/react";
import { format } from "date-fns";
import { faIR } from "date-fns/locale";
import { describe, it, expect, vi } from "vitest";
import { Calendar } from "~/components/ui/calendar";
import { solarMonth, solarNext, solarParts, solarPrevious, solarGrid } from "./persianCalendar";
import { formatLocalizedDate } from "./formatLocalizedDate";

describe("Persian civil calendar", () => {
  it("tracks Nowruz and leap Esfand through both directions", () => {
    expect(solarParts(new Date(2025, 2, 20))).toEqual({ year: 1403, month: 12, day: 30 });
    expect(solarParts(new Date(2026, 2, 20))).toEqual({ year: 1404, month: 12, day: 29 });
    expect(solarNext(new Date(2025, 2, 2))).toEqual(new Date(2025, 2, 21));
    expect(solarPrevious(new Date(2026, 2, 21))).toEqual(solarMonth(1404, 12));
    expect(formatLocalizedDate("fa", "2025-03-21")).toContain("فروردین");
    for (let year = 1300; year <= 1430; year++)
      for (let month = 1; month <= 12; month++) {
        const first = solarMonth(year, month);
        expect(solarParts(first)).toEqual({ year, month, day: 1 });
        expect(solarPrevious(solarNext(first))).toEqual(first);
      }
    expect(solarGrid(new Date(2026, 2, 21)).start.getDay()).toBe(6);
    expect(solarGrid(new Date(2026, 2, 21)).end.getDay()).toBe(5);
  });
  it("keeps local dates, selected days and limits when moving between years", () => {
    const change = vi.fn();
    render(
      <Calendar
        mode="single"
        locale={faIR}
        selected={new Date(2025, 2, 20)}
        disabled={{ before: new Date(2025, 2, 20) }}
        fromYear={2024}
        toYear={2026}
        onSelect={change}
        getDayTestId={(d) => format(d, "yyyy-MM-dd")}
      />,
    );
    expect(screen.getByTestId("2025-03-19")).toBeDisabled();
    expect(screen.getByTestId("2025-03-20")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByLabelText("ماه بعد"));
    expect(screen.getByLabelText("سال")).toHaveValue("1404");
    expect(screen.getByLabelText("ماه")).toHaveValue("1");
    fireEvent.click(screen.getByTestId("2025-03-21"));
    expect(change.mock.calls[0][0]).toEqual(new Date(2025, 2, 21));
    fireEvent.click(screen.getByLabelText("ماه قبل"));
    expect(screen.getByLabelText("ماه")).toHaveValue("12");
  });
});
