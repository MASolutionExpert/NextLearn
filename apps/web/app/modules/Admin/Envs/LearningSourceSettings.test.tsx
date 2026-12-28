import { fireEvent, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { renderWith } from "~/utils/testUtils";
import { LearningSourceSettings } from "./LearningSourceSettings";

const api = vi.hoisted(() => ({
  envControllerLearningSources: vi.fn(),
  envControllerUpdateLearningSource: vi.fn(),
}));
vi.mock("~/api/api-client", () => ({ ApiClient: { api } }));
it("verifies the Moodle form and clears credentials after saving", async () => {
  api.envControllerLearningSources.mockResolvedValue({
    data: { data: { moodle: null, defender: null } },
  });
  api.envControllerUpdateLearningSource.mockResolvedValue({
    data: { data: { items: [{ title: "Writing", detail: "W1" }] } },
  });
  renderWith({ withQuery: true }).render(<LearningSourceSettings provider="moodle" />);
  const token = await screen.findByLabelText("Web service token");
  expect(token).toHaveAttribute("type", "password");
  fireEvent.change(screen.getByLabelText("Public HTTPS site URL"), {
    target: { value: "https://school.example" },
  });
  fireEvent.change(screen.getByLabelText("Competency framework ID"), { target: { value: "7" } });
  fireEvent.change(token, { target: { value: "example" } });
  fireEvent.click(screen.getByText("Test and save"));
  await screen.findByText("Writing");
  expect(token).toHaveValue("");
  expect(api.envControllerUpdateLearningSource).toHaveBeenCalledWith({
    provider: "moodle",
    action: "connect",
    address: "https://school.example",
    identifier: "7",
    secret: "example",
  });
});
it("does not submit edited fields when refreshing Defender", async () => {
  api.envControllerLearningSources.mockResolvedValue({
    data: { data: { defender: { address: "original", identifier: "client" }, moodle: null } },
  });
  api.envControllerUpdateLearningSource.mockResolvedValue({ data: { data: { items: [] } } });
  renderWith({ withQuery: true }).render(<LearningSourceSettings provider="defender" />);
  fireEvent.change(await screen.findByLabelText("Tenant ID"), { target: { value: "changed" } });
  fireEvent.click(screen.getByText("Read saved connection"));
  await screen.findByText(/No records returned/);
  expect(api.envControllerUpdateLearningSource).toHaveBeenLastCalledWith({
    provider: "defender",
    action: "refresh",
  });
});
