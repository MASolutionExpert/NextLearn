import { PERMISSIONS, SYSTEM_ROLE_PERMISSIONS, SYSTEM_ROLE_SLUGS } from "@repo/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";

import { SettingsNavigationTabs } from "~/modules/Dashboard/Settings/components/SettingsNavigationTabs";

import "~/utils/mocks/i18next.mock";
import { Calendar } from "./calendar";
import { FormValidationError } from "./form-validation-error";

it("moves left across a disabled Jalali day and Nowruz without changing selection", () => {
  const select = vi.fn();
  const start = new Date(2026, 2, 19);
  const next = new Date(2026, 2, 21);
  render(
    <Calendar
      mode="single"
      dir="rtl"
      defaultMonth={start}
      selected={start}
      disabled={new Date(2026, 2, 20)}
      getDayTestId={(date) => String(date.getTime())}
      onSelect={select}
    />,
  );
  const day = screen.getByTestId(String(start.getTime()));
  day.focus();
  fireEvent.keyDown(day, { key: "ArrowLeft" });
  expect(screen.getByTestId(String(next.getTime()))).toHaveFocus();
  expect(select).not.toHaveBeenCalled();
});
it("announces validation errors and removes resolved messages", () => {
  const result = render(<FormValidationError message="شماره معتبر نیست" />);
  expect(screen.getByRole("alert")).toHaveTextContent("شماره معتبر نیست");
  result.rerender(<FormValidationError />);
  expect(screen.queryByRole("alert")).toBeNull();
});
it.each([
  SYSTEM_ROLE_SLUGS.ADMIN,
  SYSTEM_ROLE_SLUGS.CONTENT_CREATOR,
  SYSTEM_ROLE_SLUGS.TRAINER,
  SYSTEM_ROLE_SLUGS.STUDENT,
])("respects settings access for %s", (role) => {
  const permissions = SYSTEM_ROLE_PERMISSIONS[role];
  render(
    <MemoryRouter>
      <SettingsNavigationTabs
        canManageSettings={permissions.includes(PERMISSIONS.SETTINGS_MANAGE)}
        environmentsContent={permissions.includes(PERMISSIONS.ENV_MANAGE) && <div />}
        hasIntegrationsAvailable={false}
      />
    </MemoryRouter>,
  );
  expect(screen.getAllByRole("tab")).toHaveLength(role === SYSTEM_ROLE_SLUGS.ADMIN ? 5 : 1);
  expect(screen.getAllByRole("tab")[0]).toHaveAttribute("aria-selected", "true");
});
