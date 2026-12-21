import {
  BadGatewayException,
  BadRequestException,
  HttpException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { REDIS_CLIENT, type RedisClient } from "src/redis";
import type { CurrentUserType } from "src/common/types/current-user.type";
import { SMS_KEY, type SmsInput } from "../sms.schema";
import { EnvService } from "./env.service";

export function iranMobile(input: string) {
  const number = input
    .replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16))
    .replace(/[ ()-]/g, "")
    .replace(/^(?:\+98|0098|98|0)?(?=9\d{9}$)/, "0");
  if (!/^09\d{9}$/.test(number)) throw new BadRequestException("sms.recipient");
  return number;
}

@Injectable()
export class KavenegarService {
  constructor(
    private readonly envService: EnvService,
    @Inject(REDIS_CLIENT) private readonly redisClient: RedisClient,
  ) {}
  private async settings(): Promise<SmsInput> {
    try {
      return JSON.parse((await this.envService.getEnv(SMS_KEY)).value);
    } catch (e) {
      if (e instanceof NotFoundException) return { enabled: false, sender: "", template: "" };
      throw e;
    }
  }
  async view() {
    const { enabled, sender, template, key } = await this.settings();
    return { enabled, sender, template, hasKey: Boolean(key) };
  }
  async save(input: SmsInput, actor: CurrentUserType) {
    const { enabled, sender, template, removeKey } = input;
    if (removeKey && (enabled || input.key)) throw new BadRequestException("sms.invalid");
    const key = removeKey ? undefined : input.key || (await this.settings()).key;
    if (enabled && !key) throw new BadRequestException("sms.invalid");
    await this.envService.bulkUpsertInternalEnv(
      [{ name: SMS_KEY, value: JSON.stringify({ enabled, sender, template, key }) }],
      actor,
    );
    return { ok: true };
  }

  // Kavenegar carries its key in the path. Never propagate the request URL, provider body or exception.
  private async request(
    key: string | undefined,
    method: "account/info" | "sms/send" | "verify/lookup",
    params: Record<string, string>,
  ) {
    if (!key || !/^[a-zA-Z0-9-]+$/.test(key)) throw new BadRequestException("sms.invalid");
    try {
      const response = await fetch("https://api.kavenegar.com/v1/" + key + "/" + method + ".json", {
        method: "POST",
        body: new URLSearchParams(params),
        redirect: "error",
        signal: AbortSignal.timeout(10000),
        cache: "no-store",
      });
      const result = (await response.json()) as { return?: { status: number }; entries?: unknown };
      if (response.ok && result.return?.status === 200) return result.entries;
    } catch {
      /* Response details can include credentials, phone numbers and verification codes. */
    }
    throw new BadGatewayException("sms.unavailable");
  }
  async account(key?: string) {
    const entry = (await this.request(key || (await this.settings()).key, "account/info", {})) as {
      remaincredit?: number;
    };
    if (typeof entry?.remaincredit !== "number") throw new BadGatewayException("sms.unavailable");
    return { credit: entry.remaincredit };
  }
  private async deliver(recipient: string, payload: { message: string } | { token: string }) {
    const receptor = iranMobile(recipient);
    const { enabled, key, template, sender } = await this.settings();
    if (!enabled || !key) throw new ServiceUnavailableException("sms.disabled");
    const verify = "token" in payload;
    if (verify && (!template || !/^\d{4,10}$/.test(payload.token)))
      throw new BadRequestException("sms.invalid");
    if (!verify && !payload.message.trim()) throw new BadRequestException("sms.invalid");
    const entries = await this.request(
      key,
      verify ? "verify/lookup" : "sms/send",
      verify
        ? { receptor, template, token: payload.token, type: "sms" }
        : { receptor, message: payload.message, ...(sender ? { sender } : {}) },
    );
    const item = Array.isArray(entries) && entries.length === 1 ? entries[0] : undefined;
    if (
      !Number.isSafeInteger(item?.messageid) ||
      item.messageid <= 0 ||
      ![1, 2, 4, 5, 10].includes(item.status)
    )
      throw new BadGatewayException("sms.unavailable");
    return { messageId: String(item.messageid), status: Number(item.status) };
  }
  sendText(recipient: string, message: string) {
    return this.deliver(recipient, { message });
  }
  sendVerificationCode(recipient: string, token: string) {
    return this.deliver(recipient, { token });
  }
  async sendTest(recipient: string, actor: CurrentUserType) {
    const phone = iranMobile(recipient);
    if (!(await this.redisClient.set("sms:test:" + actor.tenantId, "1", { NX: true, EX: 60 })))
      throw new HttpException("sms.cooldown", 429);
    return this.sendText(phone, "این پیامک برای آزمایش اتصال سامانه آموزشی ارسال شده است.");
  }
}
