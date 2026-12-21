import { NotFoundException } from "@nestjs/common";
import type { RedisClient } from "src/redis";
import type { CurrentUserType } from "src/common/types/current-user.type";
import { SMS_KEY } from "../sms.schema";
import type { EnvService } from "./env.service";
import { iranMobile, KavenegarService } from "./kavenegar.service";

const config = { enabled: true, key: "KEY1", sender: "10000", template: "login" };
const actor = { tenantId: "tenant" } as CurrentUserType;
function setup() {
  const env = {
    getEnv: jest.fn().mockResolvedValue({ value: JSON.stringify(config) }),
    bulkUpsertInternalEnv: jest.fn(),
  };
  const redis = { set: jest.fn().mockResolvedValue("OK") };
  const service = new KavenegarService(
    env as unknown as EnvService,
    redis as unknown as RedisClient,
  );
  const fetcher = jest
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(
      Response.json({ return: { status: 200 }, entries: [{ messageid: 123, status: 5 }] }),
    );
  return { env, service, redis, fetcher };
}
afterEach(() => {
  jest.restoreAllMocks();
});
describe("Kavenegar", () => {
  it.each(["+98 912 123 4567", "۰۹۱۲۱۲۳۴۵۶۷", "00989121234567", "٩١٢١٢٣٤٥٦٧"])(
    "normalizes %s",
    (v) => expect(iranMobile(v)).toBe("09121234567"),
  );
  it.each(["09121234567,09121234568", "02112345678", "123"])("rejects %s", (v) =>
    expect(() => iranMobile(v)).toThrow(),
  );
  it("defaults to disabled and does not transmit", async () => {
    const { env, service, fetcher } = setup();
    env.getEnv.mockRejectedValue(new NotFoundException());
    expect(await service.view()).toEqual({
      enabled: false,
      hasKey: false,
      sender: "",
      template: "",
    });
    await expect(service.sendText("09121234567", "text")).rejects.toThrow();
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("redacts, preserves and explicitly removes credentials", async () => {
    const { env, service } = setup();
    expect(await service.view()).not.toHaveProperty("key");
    const data = { enabled: false, sender: "", template: "" };
    await service.save(data, actor);
    expect(env.bulkUpsertInternalEnv).toHaveBeenCalledWith(
      [{ name: SMS_KEY, value: JSON.stringify({ ...data, key: "KEY1" }) }],
      actor,
    );
    await service.save({ ...data, removeKey: true }, actor);
    expect(env.bulkUpsertInternalEnv).toHaveBeenLastCalledWith(
      [{ name: SMS_KEY, value: JSON.stringify(data) }],
      actor,
    );
  });
  it("checks credit without sending", async () => {
    const { fetcher, service } = setup();
    fetcher.mockResolvedValueOnce(
      Response.json({ return: { status: 200 }, entries: { remaincredit: 0 } }),
    );
    expect(await service.account()).toEqual({ credit: 0 });
    expect(fetcher.mock.calls[0][0]).toBe("https://api.kavenegar.com/v1/KEY1/account/info.json");
  });
  it("posts encoded Persian text once", async () => {
    const { service, fetcher } = setup();
    expect(await service.sendText("09121234567", "سلام & +")).toEqual({
      messageId: "123",
      status: 5,
    });
    const [url, opts] = fetcher.mock.calls[0];
    expect(url).toBe("https://api.kavenegar.com/v1/KEY1/sms/send.json");
    expect(opts).toMatchObject({ method: "POST", redirect: "error" });
    expect(Object.fromEntries(opts!.body as URLSearchParams)).toEqual({
      message: "سلام & +",
      sender: "10000",
      receptor: "09121234567",
    });
  });
  it("preserves leading zeroes on VerifyLookup and never uses an ordinary sender", async () => {
    const { service, fetcher } = setup();
    await service.sendVerificationCode("09121234567", "001234");
    const [url, opts] = fetcher.mock.calls[0];
    expect(url).toBe("https://api.kavenegar.com/v1/KEY1/verify/lookup.json");
    expect(Object.fromEntries(opts!.body as URLSearchParams)).toEqual({
      token: "001234",
      template: "login",
      receptor: "09121234567",
      type: "sms",
    });
  });
  it("blocks malformed codes and missing templates", async () => {
    const { service, fetcher, env } = setup();
    await expect(service.sendVerificationCode("09121234567", "test code")).rejects.toThrow();
    env.getEnv.mockResolvedValue({ value: JSON.stringify({ ...config, template: "" }) });
    await expect(service.sendVerificationCode("09121234567", "123456")).rejects.toThrow();
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("rejects provider failures without leaking payloads or retrying", async () => {
    const { service, fetcher } = setup();
    fetcher
      .mockRejectedValueOnce(new Error("KEY1"))
      .mockResolvedValueOnce(Response.json({ return: { status: 424, message: "KEY1" } }))
      .mockResolvedValueOnce(
        Response.json({ return: { status: 200 }, entries: [{ messageid: 123, status: 14 }] }),
      );
    for (let n = 0; n < 3; n++)
      await expect(service.sendText("09121234567", "text")).rejects.toThrow("sms.unavailable");
    expect(fetcher).toHaveBeenCalledTimes(3);
  });
  it("limits test messages per tenant", async () => {
    const { service, redis, fetcher } = setup();
    redis.set.mockResolvedValue(null);
    await expect(service.sendTest("09121234567", actor)).rejects.toThrow("sms.cooldown");
    expect(redis.set).toHaveBeenCalledWith("sms:test:tenant", "1", { NX: true, EX: 60 });
    expect(fetcher).not.toHaveBeenCalled();
  });
});
