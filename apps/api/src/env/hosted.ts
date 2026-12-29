import { BadGatewayException, BadRequestException } from "@nestjs/common";
import { createHash } from "node:crypto";
import { request } from "node:https";
import { parseStringPromise } from "xml2js";
import { publicAddress, type Conference } from "./conference";

export type Engine = "bbb" | "adobe";
export type Remote = {
  provider?: string;
  room: string;
  sid: string;
  origin: string;
  webinar: boolean;
};
type Params = Record<string, string>;
type Xml = { [key: string]: any };
const fail = () => new BadGatewayException("conference.unavailable");
const array = (v: unknown): Xml[] => (!v ? [] : Array.isArray(v) ? v : [v as Xml]);
const text = (v: unknown) => (typeof v === "string" ? v : "");
export async function decodeXml(body: string): Promise<Xml> {
  if (!body || /<!DOCTYPE|<!ENTITY/i.test(body)) throw fail();
  const parsed = await parseStringPromise(body, {
    explicitArray: false,
    trim: true,
    strict: true,
  }).catch(() => {
    throw fail();
  });
  const root = parsed?.response ?? parsed?.results;
  if (!root || (parsed.response ? root.returncode !== "SUCCESS" : root.status?.$?.code !== "ok"))
    throw fail();
  return root;
}
async function send(url: URL, body?: string, cookie?: string) {
  const ip = await publicAddress(url.href);
  return new Promise<{ xml: Xml; session?: string }>((resolve, reject) => {
    const req = request(
      url,
      {
        method: body ? "POST" : "GET",
        family: 4,
        agent: false,
        signal: AbortSignal.timeout(10000),
        lookup: (_h, _o, cb) => cb(null, ip, 4),
        headers: {
          ...(body
            ? {
                "Content-Type": "application/x-www-form-urlencoded",
                "Content-Length": Buffer.byteLength(body),
              }
            : {}),
          ...(cookie ? { Cookie: "BREEZESESSION=" + cookie } : {}),
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (chunk: Buffer) => {
          if ((size += chunk.length) > 4194304) {
            res.destroy();
            reject(fail());
          } else chunks.push(chunk);
        });
        res.on("error", () => reject(fail()));
        res.on("end", async () => {
          try {
            if (res.statusCode !== 200) throw fail();
            const session = res.headers["set-cookie"]
              ?.join(";")
              .match(/(?:^|;\s*)BREEZESESSION=([^;\s]+)/i)?.[1];
            resolve({ xml: await decodeXml(Buffer.concat(chunks).toString()), session });
          } catch {
            reject(fail());
          }
        });
      },
    );
    req.on("error", () => reject(fail()));
    req.end(body);
  });
}
export function endpoint(c: Conference, provider: Engine) {
  const raw = provider === "bbb" ? c.bbbUrl : c.adobeUrl;
  if (!raw) throw fail();
  const u = new URL(raw);
  if (u.protocol !== "https:" || u.search || u.hash || u.username || u.password) throw fail();
  if (provider === "adobe") return u.origin;
  const path = u.pathname.replace(/\/+$/, "");
  return u.origin + (path.endsWith("/api") ? path : (path || "/bigbluebutton") + "/api") + "/";
}
export function bbbLink(c: Conference, action: string, params: Params) {
  if (!c.bbbSecret) throw fail();
  const q = new URLSearchParams(params).toString();
  const checksum = createHash("sha256")
    .update(action + q + c.bbbSecret)
    .digest("hex");
  return endpoint(c, "bbb") + action + "?" + (q ? q + "&" : "") + "checksum=" + checksum;
}
const bbb = async (c: Conference, a: string, p: Params) =>
  (await send(new URL(bbbLink(c, a, p)))).xml;
async function adobe(c: Conference) {
  const url = new URL("/api/xml", endpoint(c, "adobe"));
  let cookie: string | undefined;
  async function call(action: string, params: Params = {}) {
    const res = await send(url, new URLSearchParams({ action, ...params }).toString(), cookie);
    cookie = res.session || cookie;
    return res.xml;
  }
  if (!c.adobeLogin || !c.adobePassword) throw fail();
  const common = await call("common-info");
  cookie = cookie || text(common.common?.cookie);
  await call("login", {
    login: c.adobeLogin,
    password: c.adobePassword,
    ...(c.adobeAccount ? { "account-id": c.adobeAccount } : {}),
  });
  if (!cookie) throw fail();
  return call;
}
async function folder(c: Conference, call: Awaited<ReturnType<typeof adobe>>) {
  if (c.adobeFolder) {
    await call("sco-info", { "sco-id": c.adobeFolder });
    return c.adobeFolder;
  }
  const shortcuts = await call("sco-shortcuts");
  const id = array(shortcuts.shortcuts?.sco).find((x) => x.$?.type === "my-meetings")?.$?.[
    "sco-id"
  ];
  if (!id) throw fail();
  return String(id);
}
export async function probe(c: Conference, provider: Engine) {
  if (provider === "bbb") {
    await bbb(c, "getMeetings", {});
    return;
  }
  await folder(c, await adobe(c));
}
export function verifyRemote(c: Conference, r: Remote) {
  if ((r.provider !== "bbb" && r.provider !== "adobe") || endpoint(c, r.provider) !== r.origin)
    throw new BadRequestException("conference.disabled");
}
export async function provision(
  c: Conference,
  provider: Engine,
  id: string,
  title: string,
  max: number,
  permissions: { microphoneEnabled: boolean; cameraEnabled: boolean },
  guest: boolean,
) {
  const origin = endpoint(c, provider),
    room = "nl" + id.replaceAll("-", ""),
    webinar = c.webinar;
  if (provider === "bbb") {
    const disabled = [
      !c.polls && "polls",
      !c.chat && "chat",
      !c.notes && "sharedNotes",
      !c.breakouts && "breakoutRooms",
      !c.whiteboard && "multiUserWhiteboard",
      !c.media && "externalVideos",
      !c.files && "presentation",
    ]
      .filter(Boolean)
      .join(",");
    const result = await bbb(c, "create", {
      meetingID: room,
      name: title.slice(0, 120),
      maxParticipants: String(max),
      record: String(c.recording),
      allowStartStopRecording: String(c.recording),
      guestPolicy: c.waiting ? "ASK_MODERATOR" : "ALWAYS_ACCEPT",
      lockSettingsDisableCam: String(webinar || !permissions.cameraEnabled),
      lockSettingsDisableMic: String(webinar || !permissions.microphoneEnabled),
      lockSettingsDisablePrivateChat: String(webinar || !c.chat),
      lockSettingsDisablePublicChat: String(!c.chat),
      webcamsOnlyForModerator: String(webinar),
      lockSettingsHideUserList: String(webinar),
      ...(disabled ? { disabledFeatures: disabled } : {}),
    });
    if (!result.createTime || result.meetingID !== room) throw fail();
    return { provider, origin, room, sid: String(result.createTime), webinar };
  }
  const call = await adobe(c);
  const result = await call("sco-update", {
    type: "meeting",
    "folder-id": await folder(c, call),
    name: title.slice(0, 45) + " " + room.slice(-7),
    "url-path": room,
  });
  const sid = text(result.sco?.$?.["sco-id"]);
  if (!sid) throw fail();
  await call("permissions-update", {
    "acl-id": sid,
    "principal-id": "public-access",
    "permission-id": guest ? "remove" : "denied",
  });
  return { provider, origin, room, sid, webinar };
}
export async function enter(
  c: Conference,
  r: Remote,
  id: string,
  name: string,
  moderator: boolean,
  login?: string,
) {
  verifyRemote(c, r);
  const guest = id.startsWith("guest-");
  if (r.provider === "bbb") {
    return {
      url: bbbLink(c, "join", {
        meetingID: r.room,
        createTime: r.sid,
        userID: id,
        fullName: name,
        role: moderator ? "MODERATOR" : "VIEWER",
        guest: String(guest),
        redirect: "true",
      }),
      identity: id,
    };
  }
  if (guest) return { url: r.origin + "/" + r.room + "/", identity: id };
  const account =
    c.adobeMappings
      ?.split("\n")
      .map((line) => line.split("=", 2))
      .find(([uid]) => uid.trim() === id)?.[1]
      ?.trim() || login;
  if (!account || account.toLowerCase() === c.adobeLogin?.toLowerCase())
    throw new BadRequestException("conference.disabled");
  const call = await adobe(c);
  const found = await call("principal-list", { "filter-login": account, "filter-type": "user" });
  const principal = array(found["principal-list"]?.principal).find(
    (p) => text(p.login).toLowerCase() === account.toLowerCase(),
  );
  const pid = text(principal?.$?.["principal-id"]);
  if (!pid) throw fail();
  await call("permissions-update", {
    "acl-id": r.sid,
    "principal-id": pid,
    "permission-id": moderator ? "host" : "view",
  });
  return { url: r.origin + "/" + r.room + "/", identity: pid };
}
export async function stop(c: Conference, r: Remote) {
  verifyRemote(c, r);
  if (r.provider === "bbb") {
    await bbb(c, "end", { meetingID: r.room });
    return;
  }
  const call = await adobe(c);
  await call("permissions-update", {
    "acl-id": r.sid,
    "principal-id": "public-access",
    "permission-id": "denied",
  });
  if (c.adobeShutdown) await call("meeting-end", { "sco-id": r.sid });
}
export async function publicAccess(c: Conference, r: Remote, allowed: boolean) {
  verifyRemote(c, r);
  const call = await adobe(c);
  await call("permissions-update", {
    "acl-id": r.sid,
    "principal-id": "public-access",
    "permission-id": allowed ? "remove" : "denied",
  });
}
export async function materials(
  c: Conference,
  r: Remote,
  kind: string,
  offset: number,
  id?: string,
) {
  verifyRemote(c, r);
  const items: { url: string; id: string; type: string; kind: string }[] = [];
  const add = (href: string, key: string, label: string) => {
    if (!href || !key) return;
    const url = new URL(href, r.origin);
    if (url.origin !== new URL(r.origin).origin || url.username || url.password) return;
    items.push({ url: url.href, id: key, type: label, kind });
  };
  if (r.provider === "bbb") {
    const data = await bbb(c, "getRecordings", { meetingID: r.room });
    for (const rec of array(data.recordings?.recording)) {
      if (rec.meetingID !== r.room) continue;
      for (const format of array(rec.playback?.format)) {
        if ((format.type === "presentation" || format.type === "video") !== (kind === "recording"))
          continue;
        add(format.url, rec.recordID + "-" + format.type, format.type);
      }
    }
  } else {
    const data = await (
      await adobe(c)
    )("sco-expanded-contents", {
      "sco-id": r.sid,
      ...(kind === "recording" ? { "filter-icon": "archive" } : {}),
    });
    for (const entry of array(data["expanded-scos"]?.sco ?? data.scos?.sco)) {
      if ((entry.$?.icon === "archive") !== (kind === "recording")) continue;
      add(entry["url-path"], entry.$?.["sco-id"], text(entry.name) || entry.$?.icon || kind);
    }
  }
  if (id) {
    const match = items.find((x) => x.id === id);
    if (!match) throw fail();
    return { files: [], url: match.url };
  }
  return {
    files: items.slice(offset, offset + 20).map(({ kind, id, type }) => ({ kind, id, type })),
  };
}
export async function presence(c: Conference, r: Remote) {
  verifyRemote(c, r);
  if (r.provider === "bbb") {
    const response = await bbb(c, "getMeetingInfo", { meetingID: r.room });
    if (response.meetingID !== r.room) throw fail();
    return array(response.attendees?.attendee).map((a) => ({
      id: text(a.userID),
      start: "",
      end: "",
      name: text(a.fullName),
    }));
  }
  const result = await (await adobe(c))("report-meeting-attendance", { "sco-id": r.sid });
  return array(result["report-meeting-attendance"]?.row).map((a) => ({
    id: text(a.$?.["principal-id"]),
    name: text(a["participant-name"]),
    start: text(a["date-created"]),
    end: text(a["date-end"]),
  }));
}
