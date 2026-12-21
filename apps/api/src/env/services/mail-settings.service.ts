import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { SES } from "@aws-sdk/client-ses";
import { createTransport } from "nodemailer";
import { isIPv4 } from "node:net";

import {
  isNonPublicAddress,
  resolveHostAddresses,
} from "src/integration/utils/integration-plugin-origin.utils";
import { AWSSESAdapter } from "src/common/emails/adapters/ses.adapter";
import { EnvService } from "./env.service";

import type { CurrentUserType } from "src/common/types/current-user.type";
import type { Email } from "src/common/emails/email.interface";
import type { MailInput } from "../mail.schema";

const KEY = "TENANT_MAIL_TRANSPORT";
const empty: MailInput = {
  mode: "inherit",
  host: "",
  port: 465,
  tls: "tls",
  username: "",
  region: "",
  from: "",
  sender: "",
};
const invalid = () => new BadRequestException("Invalid email settings");
const address = /^[^\s<>,;@"\\]+@[a-z\d.-]+\.[a-z]{2,}$/i;

@Injectable()
export class MailSettingsService {
  constructor(
    private readonly env: EnvService,
    private readonly config: ConfigService,
  ) {}

  async read(): Promise<MailInput> {
    try {
      return JSON.parse((await this.env.getEnv(KEY)).value);
    } catch (e) {
      if (e instanceof NotFoundException) return { ...empty };
      throw e;
    }
  }

  async view() {
    const { password, ...data } = await this.read();
    return {
      ...data,
      hasPassword: Boolean(password),
      defaultAdapter: this.config.get<string>("email.EMAIL_ADAPTER") ?? "disabled",
    };
  }

  async resolve(input: MailInput) {
    if (input.mode === "inherit" || input.mode === "disabled")
      return { ...empty, mode: input.mode };
    const { mode, host, port, tls, username, region, from, sender } = input;
    if (!address.test(from) || !username.trim() || /[<>]/.test(sender)) throw invalid();
    if (
      mode === "smtp" &&
      (!/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(host) ||
        ![25, 465, 587, 2525].includes(port) ||
        (port === 465) !== (tls === "tls"))
    )
      throw invalid();
    if (mode === "ses" && !/^[a-z]{2}(-[a-z]+){1,2}-\d$/.test(region)) throw invalid();
    let password = input.password;
    if (!password) {
      const saved = await this.read();
      if (
        ["mode", "host", "port", "tls", "username", "region"].every(
          (k) => saved[k as keyof MailInput] === input[k as keyof MailInput],
        )
      )
        password = saved.password;
    }
    if (!password) throw invalid();
    return { mode, host, port, tls, username, region, from, sender, password };
  }

  async save(data: MailInput, user: CurrentUserType) {
    const settings = await this.resolve(data);
    if (settings.mode === "smtp") await this.target(settings.host);
    await this.env.bulkUpsertInternalEnv([{ name: KEY, value: JSON.stringify(settings) }], user);
    return { ok: true };
  }

  private async target(host: string) {
    const ips = await resolveHostAddresses(host);
    const ip = ips.find(isIPv4);
    if (!ip || ips.some(isNonPublicAddress)) throw invalid();
    return ip;
  }

  async deliver(s: MailInput, email?: Email) {
    if (s.mode === "disabled" || s.mode === "inherit" || !s.password)
      throw new ServiceUnavailableException("Email delivery is disabled");
    const from = s.sender ? '"' + s.sender.replace(/["\\]/g, "") + '" <' + s.from + ">" : s.from;
    try {
      if (s.mode === "ses") {
        const ses = new SES({
          region: s.region,
          credentials: { accessKeyId: s.username, secretAccessKey: s.password },
        });
        try {
          if (email) await AWSSESAdapter.send(ses, { ...email, from });
          else await ses.getSendQuota({});
        } finally {
          ses.destroy();
        }
      } else {
        const transport = createTransport({
          host: await this.target(s.host),
          port: s.port,
          secure: s.tls === "tls",
          requireTLS: true,
          tls: { servername: s.host, rejectUnauthorized: true, minVersion: "TLSv1.2" },
          auth: { user: s.username, pass: s.password },
          connectionTimeout: 8000,
          greetingTimeout: 8000,
          socketTimeout: 20000,
          disableUrlAccess: true,
          disableFileAccess: true,
        });
        try {
          if (email) await transport.sendMail({ ...email, from });
          else await transport.verify();
        } finally {
          transport.close();
        }
      }
    } catch {
      throw new ServiceUnavailableException("Email provider connection or delivery failed");
    }
  }

  async test(input: MailInput) {
    const s = await this.resolve(input);
    if (input.recipient && !address.test(input.recipient)) throw invalid();
    await this.deliver(
      s,
      input.recipient
        ? {
            from: s.from,
            to: input.recipient,
            subject: "Email configuration test",
            text: "Your learning platform sent this message to verify email delivery.",
          }
        : undefined,
    );
    return { ok: true };
  }
}
