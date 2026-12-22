import { randomInt, randomBytes } from "node:crypto";
import {
  BadRequestException,
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { asciiDigits } from "@repo/shared";
import { and, eq, isNull } from "drizzle-orm";
import { REDIS_CLIENT, type RedisClient } from "src/redis";
import { KavenegarService, iranMobile } from "src/env/services/kavenegar.service";
import { MailSettingsService } from "src/env/services/mail-settings.service";
import { LoginMethodsService } from "src/env/services/login-methods.service";
import { dbAls } from "src/storage/db/db-als.store";
import { DB } from "src/storage/db/db.providers";
import { userNationalIds, users } from "src/storage/schema";
import { hashToken } from "./utils/hash-auth-token";
import type { DatabasePg } from "src/common";

// Count failures and consume the grant in a single Redis operation, even across replicas.
export const consumeCode = `
local raw=redis.call('GET',KEYS[1])
if not raw then return false end
local item=cjson.decode(raw)
if item.digest==ARGV[1] then redis.call('DEL',KEYS[1]);return item.uid end
item.left=item.left-1
if item.left<=0 then redis.call('DEL',KEYS[1])
else redis.call('SET',KEYS[1],cjson.encode(item),'KEEPTTL') end
return false`;

@Injectable()
export class MobileAccessService {
  constructor(
    @Inject(REDIS_CLIENT) private redis: RedisClient,
    @Inject(DB) private db: DatabasePg,
    private sms: KavenegarService,
    private mail: MailSettingsService,
    private methods: LoginMethodsService,
  ) {}
  tenant() {
    const id = dbAls.getStore()?.tenantId;
    if (!id) throw new UnauthorizedException();
    return id;
  }
  async channels() {
    const [sms, mail, methods] = await Promise.all([
      this.sms.view(),
      this.mail.view(),
      this.methods.getLoginMethods(),
    ]);
    const text = sms.enabled && sms.hasKey;
    return {
      text,
      otp: !methods.magicLink && text && !!sms.template,
      email:
        mail.mode === "inherit"
          ? ["ses", "smtp", "aws_ses"].includes(mail.defaultAdapter.toLowerCase())
          : ["smtp", "ses"].includes(mail.mode),
    };
  }
  private scoped(purpose: string, value: string) {
    return "access:" + this.tenant() + ":" + purpose + ":" + hashToken(purpose + ":" + value);
  }
  async reserve(contact: string) {
    const key = this.scoped("send", contact);
    if (!(await this.redis.set(key, "1", { EX: 60, NX: true }))) return false;
    const hour = this.scoped("hour", contact);
    const count = await this.redis.incr(hour);
    if (count === 1) await this.redis.expire(hour, 3600);
    return count <= 5;
  }
  async account(phone: string) {
    const [row] = await this.db
      .select({ id: users.id, archived: users.archived })
      .from(userNationalIds)
      .innerJoin(
        users,
        and(eq(users.id, userNationalIds.userId), eq(users.tenantId, userNationalIds.tenantId)),
      )
      .where(and(eq(userNationalIds.phone, phone), isNull(users.deletedAt)));
    return row;
  }
  async request(raw: string) {
    const phone = iranMobile(raw);
    if (!(await this.channels()).otp)
      throw new ServiceUnavailableException("accessPhone.unavailable");
    if (!(await this.reserve(phone))) return;
    const user = await this.account(phone);
    if (!user || user.archived) return;
    const code = String(randomInt(100000, 1000000));
    const key = this.scoped("otp", phone);
    await this.redis.set(
      key,
      JSON.stringify({ uid: user.id, left: 5, digest: hashToken(key + ":" + code) }),
      { EX: 120 },
    );
    try {
      await this.sms.sendVerificationCode(phone, code);
    } catch {
      await this.redis.del(key);
      throw new ServiceUnavailableException("sms.unavailable");
    }
  }
  async verify(raw: string, code: string) {
    if (!(await this.channels()).otp) throw new UnauthorizedException("accessPhone.unavailable");
    const phone = iranMobile(raw),
      key = this.scoped("otp", phone);
    const uid = await this.redis.eval(consumeCode, {
      keys: [key],
      arguments: [hashToken(key + ":" + asciiDigits(code))],
    });
    if (!uid) throw new UnauthorizedException("accessPhone.invalid");
    const user = await this.account(phone);
    if (!user || user.archived || user.id !== uid)
      throw new UnauthorizedException("accessPhone.invalid");
    return user.id;
  }
  async grant(contact: string, userId: string) {
    const token = randomBytes(32).toString("hex");
    await this.redis.set(this.scoped("link", token), JSON.stringify({ contact, userId }), {
      EX: 600,
    });
    return token;
  }
  async redeem(token: string) {
    if (!/^[a-f0-9]{64}$/.test(token))
      throw new BadRequestException("magicLink.error.invalidToken");
    const raw = await this.redis.getDel(this.scoped("link", token));
    if (!raw) throw new UnauthorizedException("magicLink.error.invalidToken");
    const grant = JSON.parse(raw) as { contact: string; userId?: string };
    if (!grant.userId) throw new UnauthorizedException("magicLink.error.invalidToken");
    return grant;
  }
  async text(phone: string, link: string) {
    await this.sms.sendText(phone, "لینک یک‌بارمصرف شما (۱۰ دقیقه): " + link);
  }
}
