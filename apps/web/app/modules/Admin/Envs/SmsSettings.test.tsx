import { fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { renderWith } from "~/utils/testUtils";
import { SmsSettings } from "./SmsSettings";

const api = vi.hoisted(() => ({
  envControllerSmsSettings: vi.fn(),
  envControllerCheckSms: vi.fn(),
  envControllerSaveSmsSettings: vi.fn(),
  envControllerSendTestSms: vi.fn(),
}));
vi.mock("~/api/api-client", () => ({ ApiClient: { api } }));
it("separates credit checks from paid sends and keeps stored keys out of the editor", async () => {
  api.envControllerSmsSettings.mockResolvedValue({
    data: { data: { enabled: true, hasKey: true, sender: "", template: "login" } },
  });
  api.envControllerCheckSms.mockResolvedValue({ data: { data: { credit: 500 } } });
  api.envControllerSendTestSms.mockResolvedValue({
    data: { data: { messageId: "123", status: 1 } },
  });
  renderWith({ withQuery: true }).render(<SmsSettings />);
  const input = await screen.findByLabelText("Kavenegar API key");
  expect(input).toHaveValue("");
  expect(input).toHaveAttribute("type", "password");
  expect(input).toHaveAttribute("dir", "ltr");
  const send = screen.getByText("Send test SMS");
  expect(send).toBeDisabled();
  fireEvent.click(screen.getByText("Test connection"));
  await screen.findByText(/500 IRR/);
  expect(api.envControllerSendTestSms).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Test mobile number"), {
    target: { value: "09121234567" },
  });
  fireEvent.click(send);
  await waitFor(() =>
    expect(api.envControllerSendTestSms).toHaveBeenCalledWith({ recipient: "09121234567" }),
  );
  await screen.findByText(/accepted message 123/);
  fireEvent.change(input, { target: { value: "newkey" } });
  expect(send).toBeDisabled();
  expect(api.envControllerSaveSmsSettings).not.toHaveBeenCalled();
});
