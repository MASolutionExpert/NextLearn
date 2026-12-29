import { BadGatewayException, BadRequestException, ForbiddenException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Type, type Static } from "@sinclair/typebox";
import { createHash, createHmac } from "node:crypto";
import { request } from "node:https";
import { isIPv4 } from "node:net";

import {
  isNonPublicAddress,
  resolveHostAddresses,
} from "src/integration/utils/integration-plugin-origin.utils";

export const CONFERENCE_KEY = "TENANT_CONFERENCE";
const optionalText = Type.Optional(Type.String({ maxLength: 300 }));
const flags = {
  bbb: Type.Optional(Type.Boolean()),
  adobe: Type.Optional(Type.Boolean()),
  adobeShutdown: Type.Optional(Type.Boolean()),
  adobeMappings: Type.Optional(Type.String({ maxLength: 32000 })),
  bbbUrl: optionalText,
  adobeUrl: optionalText,
  adobeLogin: optionalText,
  adobeAccount: optionalText,
  adobeFolder: optionalText,
  livekit: Type.Boolean(),
  plugnmeet: Type.Boolean(),
  preferred: Type.Union([
    Type.Literal("livekit"),
    Type.Literal("plugnmeet"),
    Type.Literal("bbb"),
    Type.Literal("adobe"),
  ]),
  origin: Type.String({ maxLength: 300 }),
  webinar: Type.Boolean(),
  recording: Type.Boolean(),
  polls: Type.Boolean(),
  chat: Type.Boolean(),
  files: Type.Boolean(),
  whiteboard: Type.Boolean(),
  notes: Type.Boolean(),
  breakouts: Type.Boolean(),
  waiting: Type.Boolean(),
  media: Type.Boolean(),
  broadcast: Type.Boolean(),
  ingress: Type.Boolean(),
  insights: Type.Boolean(),
  sip: Type.Boolean(),
  externalLink: Type.Boolean(),
  background: Type.Boolean(),
  raiseHand: Type.Boolean(),
};
const credential = Type.Optional(
  Type.String({ minLength: 1, maxLength: 1024, pattern: "^[!-~]+$" }),
);
export const conferenceInput = Type.Object(
  {
    ...flags,
    bbbSecret: credential,
    adobePassword: Type.Optional(Type.String({ minLength: 1, maxLength: 1024 })),
    key: credential,
    secret: credential,
  },
  { additionalProperties: false },
);
export const conferenceView = Type.Object({
  ...flags,
  bbbStored: Type.Boolean(),
  adobeStored: Type.Boolean(),
  hasCredentials: Type.Boolean(),
  livekitReady: Type.Boolean(),
});
export type Conference = Static<typeof conferenceInput>;
export const defaults: Conference = {
  livekit: true,
  plugnmeet: false,
  preferred: "livekit",
  origin: "",
  webinar: false,
  recording: false,
  polls: true,
  chat: true,
  files: false,
  whiteboard: true,
  notes: true,
  breakouts: true,
  waiting: false,
  media: true,
  broadcast: false,
  ingress: false,
  insights: false,
  sip: false,
  externalLink: false,
  background: true,
  raiseHand: true,
};
export const invalid = () => new BadRequestException("conference.invalid");
const upstream = () => new BadGatewayException("conference.unavailable");

export function selectEngine(config: Conference, livekitReady: boolean) {
  const active = {
    bbb: !!(config.bbb && config.bbbUrl && config.bbbSecret),
    adobe: !!(config.adobe && config.adobeUrl && config.adobeLogin && config.adobePassword),
    livekit: config.livekit && livekitReady,
    plugnmeet: config.plugnmeet && !!(config.origin && config.key && config.secret),
  };
  return active[config.preferred]
    ? config.preferred
    : active.livekit
      ? "livekit"
      : active.plugnmeet
        ? "plugnmeet"
        : active.bbb
          ? "bbb"
          : active.adobe
            ? "adobe"
            : null;
}

export function prepare(input: Conference, stored: Conference): Conference {
  let origin = "";
  if (input.origin) {
    let url: URL;
    try {
      url = new URL(input.origin);
    } catch {
      throw invalid();
    }
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.pathname !== "/" ||
      !url.hostname.includes(".")
    )
      throw invalid();
    origin = url.origin;
  }
  const retain = origin === stored.origin && !input.key && !input.secret;
  const key = retain ? stored.key : input.key,
    secret = retain ? stored.secret : input.secret;
  if (!!key !== !!secret || (input.plugnmeet && !(key && secret && origin)) || (key && !origin))
    throw invalid();
  for (const endpoint of [input.bbbUrl, input.adobeUrl]) {
    if (!endpoint) continue;
    let url: URL;
    try {
      url = new URL(endpoint);
    } catch {
      throw invalid();
    }
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      !url.hostname.includes(".")
    )
      throw invalid();
  }
  const bbbSecret =
    input.bbbSecret ?? (input.bbbUrl === stored.bbbUrl ? stored.bbbSecret : undefined);
  const adobePassword =
    input.adobePassword ??
    (input.adobeUrl === stored.adobeUrl &&
    input.adobeLogin === stored.adobeLogin &&
    input.adobeAccount === stored.adobeAccount
      ? stored.adobePassword
      : undefined);
  if (
    !!input.bbbUrl !== !!bbbSecret ||
    !!input.adobeUrl !== !!adobePassword ||
    !!input.adobeUrl !== !!input.adobeLogin
  )
    throw invalid();
  if ((input.bbb && !bbbSecret) || (input.adobe && !adobePassword)) throw invalid();
  if (input.adobeUrl && !["/", "/api/xml", "/api/xml/"].includes(new URL(input.adobeUrl).pathname))
    throw invalid();
  const seen = new Set<string>();
  for (const line of input.adobeMappings?.split("\n").filter((x) => x.trim()) ?? []) {
    if (!/^[a-f0-9-]{36}=[^=\s]+$/i.test(line) || seen.has(line.split("=")[1].toLowerCase()))
      throw invalid();
    seen.add(line.split("=")[1].toLowerCase());
  }
  return { ...input, origin, key, secret, bbbSecret, adobePassword };
}

export async function publicAddress(origin: string) {
  const ips = await resolveHostAddresses(new URL(origin).hostname);
  const ip = ips.find(isIPv4);
  if (!ip || ips.some(isNonPublicAddress)) throw invalid();
  return ip;
}

type FileEntry = {
  room_id: string;
  room_sid?: string;
  artifact_id?: string;
  record_id?: string;
  type?: string | number;
  file_size?: number;
  duration?: number;
};
type Response = {
  status: boolean;
  room_info?: { sid: string; room_id: string };
  token?: string;
  result?: { artifacts_list?: FileEntry[]; recordings_list?: FileEntry[] };
};
export function signature(body: string, secret: string) {
  return createHmac("sha256", secret).update(body).digest("hex");
}

export async function call(config: Conference, path: string, payload: object): Promise<Response> {
  const { origin, key, secret } = config;
  if (!origin || !key || !secret) throw invalid();
  const ip = await publicAddress(origin);
  const body = JSON.stringify(payload);
  return new Promise((resolve, reject) => {
    const req = request(
      origin + "/auth/" + path,
      {
        method: "POST",
        agent: false,
        family: 4,
        lookup: (_host, _options, cb) => cb(null, ip, 4),
        signal: AbortSignal.timeout(12000),
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body),
          "API-KEY": key,
          "HASH-SIGNATURE": signature(body, secret),
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > 4194304) {
            res.destroy();
            reject(upstream());
          } else chunks.push(chunk);
        });
        res.on("error", () => reject(upstream()));
        res.on("end", () => {
          try {
            const data = JSON.parse(Buffer.concat(chunks).toString()) as Response;
            if (res.statusCode !== 200 || data.status !== true) return reject(upstream());
            resolve(data);
          } catch {
            reject(upstream());
          }
        });
      },
    );
    req.on("error", () => reject(upstream()));
    req.end(body);
  });
}

export function roomPayload(
  c: Conference,
  id: string,
  title: string,
  max: number,
  callback: string,
) {
  const allow = (value: boolean) => ({ is_allow: value });
  return {
    room_id: id,
    max_participants: max,
    metadata: {
      room_title: title,
      webhook_url: callback,
      room_features: {
        allow_webcams: true,
        mute_on_start: true,
        allow_screen_share: true,
        admin_only_webcams: c.webinar,
        allow_view_other_webcams: true,
        allow_view_other_users_list: !c.webinar,
        enable_analytics: true,
        allow_virtual_bg: c.background,
        allow_raise_hand: c.raiseHand,
        auto_gen_user_id: false,
        recording_features: {
          ...allow(c.recording),
          is_allow_cloud: c.recording,
          is_allow_local: c.recording,
          enable_auto_cloud_recording: false,
          only_record_admin_webcams: c.webinar,
        },
        chat_features: { ...allow(c.chat), is_allow_file_upload: c.chat && c.files },
        shared_note_pad_features: allow(c.notes),
        whiteboard_features: allow(c.whiteboard),
        external_media_player_features: allow(c.media),
        external_broadcasting_features: { ...allow(c.broadcast), is_allow_rtmp: c.broadcast },
        waiting_room_features: { is_active: c.waiting },
        breakout_room_features: {
          ...allow(c.breakouts),
          allowed_number_rooms: 8,
          allow_return_to_main_room: true,
        },
        display_external_link_features: allow(c.externalLink),
        ingress_features: allow(c.ingress),
        polls_features: allow(c.polls),
        insights_features: {
          ...allow(c.insights),
          transcription_features: {
            ...allow(c.insights),
            is_allow_translation: c.insights,
            is_allow_speech_synthesis: c.insights,
          },
          chat_translation_features: allow(c.insights),
          ai_features: {
            ...allow(c.insights),
            ai_text_chat_features: allow(c.insights),
            meeting_summarization_features: allow(c.insights),
          },
        },
        sip_dial_in_features: {
          ...allow(c.sip),
          enable_dial_in_on_create: false,
          hide_phone_number: true,
        },
        end_to_end_encryption_features: {
          is_enabled: false,
          enabled_self_insert_encryption_key: false,
        },
      },
      default_lock_settings: {
        lock_microphone: c.webinar,
        lock_webcam: c.webinar,
        lock_screen_sharing: true,
        lock_whiteboard: true,
        lock_shared_notepad: true,
        lock_chat: !c.chat,
        lock_chat_send_message: !c.chat,
        lock_chat_file_share: !c.files,
        lock_private_chat: c.webinar,
      },
    },
  };
}

export function joinPayload(
  id: string,
  uid: string,
  name: string,
  moderator: boolean,
  webinar: boolean,
  permissions: { microphoneEnabled: boolean; cameraEnabled: boolean },
) {
  return {
    room_id: id,
    user_info: {
      name,
      user_id: uid,
      is_admin: moderator,
      is_hidden: false,
      client_type: "WEB",
      user_metadata: {
        lock_settings: {
          lock_microphone: !moderator && (webinar || !permissions.microphoneEnabled),
          lock_webcam: !moderator && (webinar || !permissions.cameraEnabled),
          lock_screen_sharing: !moderator,
          lock_whiteboard: !moderator,
          lock_shared_notepad: !moderator,
        },
      },
    },
  };
}

export function verifyHook(c: Conference, raw: string, token: string) {
  try {
    if (!c.secret || !c.key) throw invalid();
    const claims = new JwtService().verify<{ sha256: string; iss?: string }>(
      token.replace(/^Bearer /i, ""),
      { secret: c.secret, algorithms: ["HS256"] },
    );
    if (
      (claims.iss && claims.iss !== c.key) ||
      claims.sha256 !== createHash("sha256").update(raw).digest("base64")
    )
      throw invalid();
  } catch {
    throw new ForbiddenException();
  }
}

export async function providerFiles(
  c: Conference,
  room: string,
  sid: string,
  kind: "artifact" | "recording",
  offset: number,
) {
  const result = (
    await call(c, kind + "/fetch", { room_ids: [room], room_sid: sid, from: offset, limit: 50 })
  ).result;
  const list = (kind === "artifact" ? result?.artifacts_list : result?.recordings_list) ?? [];
  return list
    .filter((f) => f.room_id === room && (!f.room_sid || f.room_sid === sid))
    .flatMap((f) => {
      const id = kind === "artifact" ? f.artifact_id : f.record_id;
      return id ? [{ id, type: String(f.type ?? kind), kind }] : [];
    });
}
export async function fileLink(
  c: Conference,
  room: string,
  sid: string,
  kind: "artifact" | "recording",
  offset: number,
  id: string,
) {
  const files = await providerFiles(c, room, sid, kind, offset);
  if (!files.some((f) => f.id === id)) throw new ForbiddenException();
  const { token } = await call(c, kind + "/getDownloadToken", {
    [kind === "artifact" ? "artifact_id" : "record_id"]: id,
  });
  if (!token) throw upstream();
  return c.origin + "/download/" + kind + "/" + encodeURIComponent(token);
}
