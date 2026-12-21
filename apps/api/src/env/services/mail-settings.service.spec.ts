import { BadRequestException, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

import { MailSettingsService } from "./mail-settings.service";

import type { EnvService } from "./env.service";
import type { MailInput } from "../mail.schema";

const account: MailInput = {
  mode: "smtp",
  host: "smtp.example.org",
  port: 465,
  tls: "tls",
  username: "mailer",
  password: "private-value",
  from: "sender@example.org",
  sender: "Office",
  region: "",
};
const service = (getEnv = jest.fn().mockResolvedValue({ value: JSON.stringify(account) })) =>
  new MailSettingsService({ getEnv } as unknown as EnvService, new ConfigService());
describe("tenant mail", () => {
  it("returns no secret", async () => {
    const v = await service().view();
    expect(v.hasPassword).toBe(true);
    expect(v).not.toHaveProperty("password");
  });
  it("inherits only when missing", async () => {
    expect((await service(jest.fn().mockRejectedValue(new NotFoundException())).read()).mode).toBe(
      "inherit",
    );
    await expect(service(jest.fn().mockRejectedValue(new Error("db"))).read()).rejects.toThrow(
      "db",
    );
  });
  it("keeps the password for the same endpoint", async () => {
    expect((await service().resolve({ ...account, password: "" })).password).toBe(account.password);
  });
  it.each([
    { host: "other.example.org" },
    { username: "someone" },
    { port: 587, tls: "starttls" as const },
  ])("requires a fresh secret on endpoint changes", async (change) => {
    await expect(service().resolve({ ...account, ...change, password: "" })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
  it.each([
    { host: "localhost" },
    { host: "127.0.0.1" },
    { port: 80 },
    { port: 587 },
    { from: "a@b.org\nBcc: other@demo.com" },
  ])("rejects invalid SMTP configuration", async (change) => {
    await expect(service().resolve({ ...account, ...change })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
  it("clears credentials on disable", async () => {
    const s = await service().resolve({ ...account, mode: "disabled" });
    expect(s.password).toBeUndefined();
    await expect(service().deliver(s)).rejects.toThrow("disabled");
  });
});
