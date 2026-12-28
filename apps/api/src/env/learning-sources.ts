import { BadGatewayException, BadRequestException, NotFoundException } from "@nestjs/common";
import { Type, type Static } from "@sinclair/typebox";
import axios from "axios";
import { Agent } from "node:https";
import type { CurrentUserType } from "src/common/types/current-user.type";
import { publicAddress } from "./conference";
import type { EnvService } from "./services/env.service";

const keys = { moodle: "TENANT_MOODLE_SOURCE", defender: "TENANT_DEFENDER_SOURCE" };
type Provider = keyof typeof keys;
const field = Type.Optional(Type.String({ maxLength: 1024 }));
export const sourceInput = Type.Object(
  {
    provider: Type.Union([Type.Literal("moodle"), Type.Literal("defender")]),
    action: Type.Union([
      Type.Literal("connect"),
      Type.Literal("refresh"),
      Type.Literal("disconnect"),
    ]),
    address: field,
    identifier: field,
    secret: Type.Optional(Type.String({ maxLength: 4096 })),
  },
  { additionalProperties: false },
);
export type SourceInput = Static<typeof sourceInput>;
const metadata = Type.Object({ address: Type.String(), identifier: Type.String() });
export const sourceView = Type.Object({
  moodle: Type.Union([metadata, Type.Null()]),
  defender: Type.Union([metadata, Type.Null()]),
});
export const sourceResult = Type.Object({
  items: Type.Array(Type.Object({ title: Type.String(), detail: Type.String() })),
});
type Config = { address: string; identifier: string; secret: string };
async function read(env: EnvService, provider: Provider): Promise<Config | null> {
  try {
    return JSON.parse((await env.getEnv(keys[provider])).value);
  } catch (e) {
    if (e instanceof NotFoundException) return null;
    throw e;
  }
}
export async function sourceSettings(env: EnvService) {
  const status = async (p: Provider) => {
    const c = await read(env, p);
    return c && { address: c.address, identifier: c.identifier };
  };
  return { moodle: await status("moodle"), defender: await status("defender") };
}
const guid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const options = () => ({
  maxRedirects: 0,
  proxy: false as const,
  signal: AbortSignal.timeout(10000),
  maxContentLength: 2097152,
});
async function preview(provider: Provider, { address, identifier, secret }: Config) {
  if (provider === "moodle") {
    const url = new URL(address);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.port ||
      !/^https:\/\/[^?#]+$/i.test(address) ||
      !/^[1-9]\d{0,14}$/.test(identifier)
    )
      throw new Error();
    const ip = await publicAddress(url.origin);
    const httpsAgent = new Agent({
      family: 4,
      keepAlive: false,
      lookup: (_host, _options, cb) => cb(null, ip, 4),
    });
    url.pathname = url.pathname.replace(/\/+$/, "") + "/webservice/rest/server.php";
    const { data } = await axios.post(
      url.href,
      new URLSearchParams({
        wstoken: secret,
        moodlewsrestformat: "json",
        wsfunction: "core_competency_list_competencies",
        "filters[0][column]": "competencyframeworkid",
        "filters[0][value]": identifier,
        sort: "shortname",
        order: "ASC",
        skip: "0",
        limit: "25",
      }),
      { ...options(), httpsAgent, family: 4 },
    );
    if (!Array.isArray(data)) throw new Error();
    return data.slice(0, 25).map((row) => {
      if (typeof row.shortname !== "string" || !Number.isInteger(row.id)) throw new Error();
      return { title: row.shortname, detail: String(row.idnumber || row.id) };
    });
  }
  if (!guid.test(address) || !guid.test(identifier)) throw new Error();
  const token = await axios.post(
    "https://login.microsoftonline.com/" + address + "/oauth2/v2.0/token",
    new URLSearchParams({
      client_id: identifier,
      client_secret: secret,
      grant_type: "client_credentials",
      scope: "https://graph.microsoft.com/.default",
    }),
    options(),
  );
  if (typeof token.data?.access_token !== "string" || !token.data.access_token) throw new Error();
  const { data } = await axios.get(
    "https://graph.microsoft.com/v1.0/security/attackSimulation/simulations",
    { ...options(), headers: { Authorization: "Bearer " + token.data.access_token } },
  );
  if (!Array.isArray(data?.value)) throw new Error();
  return data.value.slice(0, 25).map((row: { displayName: string; status: string }) => {
    if (typeof row.displayName !== "string" || typeof row.status !== "string") throw new Error();
    return { title: row.displayName, detail: row.status };
  });
}
export async function updateSource(env: EnvService, input: SourceInput, actor: CurrentUserType) {
  const { provider, action } = input;
  const name = keys[provider];
  if (action === "disconnect") {
    await env.removeEnvValues([name], actor);
    return { items: [] };
  }
  const config =
    action === "refresh"
      ? await read(env, provider)
      : {
          address: input.address?.trim() || "",
          identifier: input.identifier?.trim() || "",
          secret: input.secret || "",
        };
  if (!config?.address || !config.identifier || !config.secret.trim())
    throw new BadRequestException("Missing connection details");
  const items = await preview(provider, config).catch(() => {
    throw new BadGatewayException("Cannot verify learning source");
  });
  if (action === "connect")
    await env.bulkUpsertInternalEnv([{ name, value: JSON.stringify(config) }], actor);
  return { items };
}
