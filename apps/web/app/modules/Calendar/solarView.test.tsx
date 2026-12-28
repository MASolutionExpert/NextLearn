import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import { render, fireEvent, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { useState, useRef } from "react";
import { solarView } from "./solarView";
import { solarNext } from "~/utils/persianCalendar";
function Month() {
  const [range, set] = useState("");
  const ref = useRef<FullCalendar>(null);
  return (
    <>
      <output>{range}</output>
      <FullCalendar
        ref={ref}
        initialDate="2025-03-20"
        plugins={[dayGridPlugin]}
        initialView="solarMonth"
        direction="rtl"
        locale="fa"
        firstDay={6}
        fixedWeekCount={false}
        views={{ solarMonth: { ...solarView, buttonText: "ماه" } }}
        customButtons={{
          solarNext: {
            text: "بعدی",
            click: () => {
              const api = ref.current!.getApi();
              api.gotoDate(solarNext(api.getDate()));
            },
          },
        }}
        datesSet={(args) => set(args.startStr)}
        headerToolbar={{ start: "solarNext", center: "title", end: "solarMonth" }}
      />
    </>
  );
}
it("renders Persian months in the main event calendar and crosses Nowruz", () => {
  const { container } = render(<Month />);
  expect(container.querySelector(".fc-toolbar-title")?.textContent).toContain("اسفند");
  expect(
    container.querySelectorAll(".fc-daygrid-body tbody tr:first-child > td.fc-daygrid-day"),
  ).toHaveLength(7);
  fireEvent.click(screen.getByText("بعدی"));
  expect(container.querySelector(".fc-toolbar-title")?.textContent).toContain("فروردین");
});
