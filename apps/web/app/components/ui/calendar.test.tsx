import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Calendar } from "./calendar";

describe("shared calendar", () => {
  it("supports month navigation, a disabled date and keyboard focus", () => {
    const onSelect = vi.fn();
    render(
      <Calendar
        variant="default"
        mode="single"
        captionLayout="dropdown"
        defaultMonth={new Date(2026, 0, 1)}
        disabled={new Date(2026, 0, 5)}
        getDayTestId={(date) => String(date.getTime())}
        onSelect={onSelect}
      />,
    );
    const day = (month: number, date: number) =>
      screen.getByTestId(String(new Date(2026, month, date).getTime()));
    expect(day(0, 5)).toBeDisabled();
    fireEvent.click(day(0, 6));
    expect(onSelect.mock.calls[0][0]).toEqual(new Date(2026, 0, 6));
    fireEvent.keyDown(day(0, 6), { key: "ArrowRight" });
    expect(day(0, 7)).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: /next month/i }));
    expect(day(1, 15)).toBeInTheDocument();
    expect(screen.getAllByRole("combobox")).toHaveLength(2);
  });

  it("keeps streak indicators inside a single table cell", () => {
    const { container } = render(
      <Calendar defaultMonth={new Date(2026, 0, 1)} dates={["2026-01-19"]} />,
    );
    expect(container.querySelector("td td")).toBeNull();
    expect(container.querySelector('td[data-day="2026-01-19"] svg')).toBeInTheDocument();
  });
});
