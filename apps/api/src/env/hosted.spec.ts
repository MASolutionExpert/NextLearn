import { EventEmitter } from "node:events";
import { request } from "node:https";
import { defaults, selectEngine } from "./conference";
import { stop, materials, probe, provision, enter, presence, decodeXml } from "./hosted";
jest.mock("node:https", () => ({ ...jest.requireActual("node:https"), request: jest.fn() }));
jest.mock("./conference", () => ({
  ...jest.requireActual("./conference"),
  publicAddress: async () => "192.0.2.1",
}));
const c = {
  ...defaults,
  bbb: true,
  bbbUrl: "https://bbb.invalid",
  bbbSecret: "fixture",
  adobe: true,
  adobeUrl: "https://connect.invalid",
  adobeLogin: "admin",
  adobePassword: "fixture",
  webinar: true,
};
const args = ["abc", "کلاس", 20, { cameraEnabled: true, microphoneEnabled: true }, false] as const;
const calls: URLSearchParams[] = [];
beforeEach(() => {
  calls.length = 0;
  (request as jest.Mock).mockImplementation(
    (url: URL, _options: unknown, cb: (res: EventEmitter) => void) => {
      const req = new EventEmitter();
      return Object.assign(req, {
        end: (body: string) => {
          const params = body ? new URLSearchParams(body) : url.searchParams;
          calls.push(params);
          const res = Object.assign(new EventEmitter(), {
            statusCode: 200,
            headers: { "set-cookie": ["BREEZESESSION=fixture; Path=/"] },
          });
          cb(res);
          const xml = body
            ? '<results><status code="ok"/><shortcuts><sco type="my-meetings" sco-id="1"/></shortcuts><sco sco-id="3"/><principal-list><principal principal-id="9"><login>teacher</login></principal></principal-list></results>'
            : "<response><returncode>SUCCESS</returncode><meetingID>nlabc</meetingID><createTime>123</createTime><attendees><attendee><userID>u</userID></attendee></attendees><recordings><recording><meetingID>nlabc</meetingID><recordID>r1</recordID><playback><format><type>video</type><url>https://bbb.invalid/video</url></format><format><type>presentation</type><url>https://other.invalid/video</url></format></playback></recording></recordings></response>";
          res.emit("data", Buffer.from(xml));
          res.emit("end");
        },
      });
    },
  );
});
it("probes BBB, locks webinar participants and tracks identities", async () => {
  await probe(c, "bbb");
  const room = await provision(c, "bbb", ...args);
  expect(calls[1].get("lockSettingsDisableMic")).toBe("true");
  for (const host of [true, false]) {
    const link = await enter(c, room, host ? "u" : "guest-1", "نام", host);
    expect(new URL(link.url).searchParams.get("role")).toBe(host ? "MODERATOR" : "VIEWER");
  }
  expect(await presence(c, room)).toMatchObject([{ id: "u" }]);
  await expect(
    enter({ ...c, bbbUrl: "https://other.invalid" }, room, "u", "u", true),
  ).rejects.toThrow();
});
it("checks Adobe folder and assigns hosts without exposing the service session", async () => {
  await probe(c, "adobe");
  expect(calls.map((x) => x.get("action"))).toEqual(["common-info", "login", "sco-shortcuts"]);
  const room = await provision(c, "adobe", ...args);
  expect(calls.at(-1)?.get("permission-id")).toBe("denied");
  expect(await enter(c, room, "u", "teacher", true, "teacher")).toEqual({
    url: "https://connect.invalid/nlabc/",
    identity: "9",
  });
  expect(calls.at(-1)?.get("permission-id")).toBe("host");
  await expect(enter(c, room, "u", "admin", true, "admin")).rejects.toThrow();
});
it("routes new starts by preference", () => {
  for (const preferred of ["bbb", "adobe"] as const)
    expect(selectEngine({ ...c, preferred }, true)).toBe(preferred);
});
it.each([
  '<results><status code="denied"/></results>',
  "<response><returncode>FAILED</returncode></response>",
  "<!DOCTYPE response><response/>",
  "broken",
])("rejects unsuccessful replies %s", async (xml) => {
  await expect(decodeXml(xml)).rejects.toThrow();
});
it("limits recording links to the configured provider and room", async () => {
  const room = await provision(c, "bbb", ...args);
  expect((await materials(c, room, "recording", 0)).files).toHaveLength(1);
  expect((await materials(c, room, "recording", 0, "r1-video")).url).toBe(
    "https://bbb.invalid/video",
  );
  await expect(materials(c, room, "recording", 0, "r1-presentation")).rejects.toThrow();
  await stop(c, room);
  expect(calls.at(-1)?.get("meetingID")).toBe(room.room);
});
it("only requests Adobe meeting-end when configured", async () => {
  const room = await provision(c, "adobe", ...args);
  await stop(c, room);
  expect(calls.at(-1)?.get("permission-id")).toBe("denied");
  await stop({ ...c, adobeShutdown: true }, room);
  expect(calls.at(-1)?.get("action")).toBe("meeting-end");
});
