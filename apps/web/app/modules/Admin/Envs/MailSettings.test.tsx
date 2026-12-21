import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderWith } from "~/utils/testUtils";
import { MailSettings } from "./MailSettings";

const mocks = vi.hoisted(() => ({ read: vi.fn(), save: vi.fn(), test: vi.fn() }));
vi.mock("~/api/api-client", () => ({
  ApiClient: {
    api: {
      envControllerMailSettings: mocks.read,
      envControllerSaveMailSettings: mocks.save,
      envControllerTestMail: mocks.test,
    },
  },
}));

describe("Mail settings", () => {
  it("keeps the stored secret out of the form and separates verification from delivery", async () => {
    mocks.read.mockResolvedValue({
      data: {
        data: {
          mode: "smtp",
          host: "smtp.example.org",
          port: 465,
          tls: "tls",
          username: "mailer",
          hasPassword: true,
          from: "sender@example.org",
          sender: "",
          region: "",
          defaultAdapter: "disabled",
        },
      },
    });
    renderWith({ withQuery: true }).render(<MailSettings />);
    fireEvent.click(screen.getByText("Email delivery"));
    const password = (await screen.findByLabelText("Password")) as HTMLInputElement;
    expect(password.value).toBe("");
    expect(password.dir).toBe("ltr");
    fireEvent.click(screen.getByText("Test connection"));
    await waitFor(() => expect(mocks.test).toHaveBeenCalledTimes(1));
    expect(mocks.test.mock.calls[0][0]).not.toHaveProperty("password");
    expect(mocks.test.mock.calls[0][0]).not.toHaveProperty("recipient");
    expect(mocks.save).not.toHaveBeenCalled();
    await screen.findByText("Connection verified.");
    fireEvent.change(screen.getByLabelText("Test recipient"), {
      target: { value: "someone@example.org" },
    });
    fireEvent.click(screen.getByText("Send test email"));
    await waitFor(() => expect(mocks.test).toHaveBeenCalledTimes(2));
    expect(mocks.test.mock.calls[1][0].recipient).toBe("someone@example.org");
  });
});
