import { useLocation } from "@remix-run/react";
import { createRemixStub } from "@remix-run/testing";
import { screen } from "@testing-library/react";
import { expect, it } from "vitest";

import LegacyEnvs from "~/modules/Admin/Envs/LegacyEnvs.page";
import { renderWith } from "~/utils/testUtils";

import { SettingsNavigationTabs } from "./SettingsNavigationTabs";

function renderSettings(allowed: boolean, path: string) {
  function Settings() {
    const location = useLocation();
    return (
      <SettingsNavigationTabs
        canManageSettings={false}
        accountContent={<span>Account pane</span>}
        environmentsContent={allowed ? <span>{location.search + location.hash}</span> : null}
      />
    );
  }
  const Router = createRemixStub([
    { path: "/admin/envs", Component: LegacyEnvs },
    { path: "/settings", Component: Settings },
  ]);
  renderWith({ withQuery: true }).render(<Router initialEntries={[path]} />);
}
it("preserves service anchors and query parameters from old environment links", async () => {
  renderSettings(true, "/admin/envs?lang=en#liveTraining");
  expect(await screen.findByText("?lang=en&tab=environments#liveTraining")).toBeInTheDocument();
  expect(screen.getByRole("tab", { name: "Environments" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});
it("does not render a protected tab for a direct link without permission", async () => {
  renderSettings(false, "/settings?tab=environments");
  expect(await screen.findByText("Account pane")).toBeInTheDocument();
  expect(screen.queryByRole("tab", { name: "Environments" })).toBeNull();
});
