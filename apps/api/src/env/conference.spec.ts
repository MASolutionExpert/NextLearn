import { JwtService } from "@nestjs/jwt";
import { createHash } from "node:crypto";
import {
  defaults,
  prepare,
  selectEngine,
  roomPayload,
  joinPayload,
  signature,
  verifyHook,
  publicAddress,
} from "./conference";
const config = {
  ...defaults,
  origin: "https://meet.example.org",
  key: "test",
  secret: "fixture",
  plugnmeet: true,
};
describe("conference integration", () => {
  it("selects only configured, enabled engines for new sessions", () => {
    expect(selectEngine(defaults, false)).toBeNull();
    expect(selectEngine(config, true)).toBe("livekit");
    expect(selectEngine(config, false)).toBe("plugnmeet");
    expect(selectEngine({ ...config, livekit: false }, true)).toBe("plugnmeet");
    expect(selectEngine({ ...config, livekit: false, plugnmeet: false }, true)).toBeNull();
  });
  it("keeps a credential pair tied to its origin", () => {
    const form = { ...defaults, plugnmeet: true, origin: config.origin + "/" };
    expect(prepare(form, config)).toEqual(config);
    expect(() => prepare({ ...form, origin: "https://another.example.org" }, config)).toThrow();
    expect(() => prepare({ ...form, key: "other" }, config)).toThrow();
  });
  it.each([
    "http://meet.example.org",
    "https://user@meet.example.org",
    "https://meet.example.org/auth/",
    "https://localhost",
  ])("rejects %s", (origin) => {
    expect(() => prepare({ ...config, origin }, defaults)).toThrow();
  });
  it("rejects loopback", async () => {
    await expect(publicAddress("https://127.0.0.1")).rejects.toThrow();
  });
  it("signs exactly the transmitted body", () => {
    expect(signature("The quick brown fox jumps over the lazy dog", "key")).toBe(
      "f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8",
    );
  });
  it("verifies the callback against the tenant secret and original bytes", () => {
    const raw = JSON.stringify({ event: "participant_left" });
    const token = new JwtService().sign(
      { sha256: createHash("sha256").update(raw).digest("base64") },
      { issuer: config.key, secret: config.secret, expiresIn: 60 },
    );
    verifyHook(config, raw, "Bearer " + token);
    expect(() => verifyHook(config, raw + " ", token)).toThrow();
    expect(() => verifyHook({ ...config, secret: "other" }, raw, token)).toThrow();
  });
  it("locks webinar viewers without restricting moderators", () => {
    const media = { microphoneEnabled: true, cameraEnabled: true };
    const payload = roomPayload(
      { ...config, webinar: true },
      "id",
      "title",
      50,
      "https://school.example.org",
    );
    expect(payload.metadata.room_features.admin_only_webcams).toBe(true);
    for (const moderator of [false, true]) {
      const user = joinPayload("id", "uid", "name", moderator, true, media).user_info;
      expect(user.is_admin).toBe(moderator);
      expect(user.user_metadata.lock_settings.lock_microphone).toBe(!moderator);
      expect(user.user_metadata.lock_settings.lock_webcam).toBe(!moderator);
    }
  });
});

describe("Hosted provider credentials", () => {
  const bbbUrl = "https://bbb.example.org/bigbluebutton/api/";
  const adobeUrl = "https://connect.example.org";
  const publicFields = { ...defaults, bbbUrl, adobeUrl, adobeLogin: "test@example.org" };
  const stored = { ...publicFields, bbbSecret: "example", adobePassword: "test only" };
  it("keeps unchanged credentials only for the same provider account", () => {
    expect(prepare(publicFields, stored)).toMatchObject(stored);
    expect(() => prepare({ ...publicFields, adobeLogin: "other" }, stored)).toThrow();
    expect(() =>
      prepare({ ...publicFields, bbbUrl: "https://another.example.org" }, stored),
    ).toThrow();
    expect(prepare(defaults, stored).adobePassword).toBeUndefined();
    expect(prepare(defaults, stored).bbbSecret).toBeUndefined();
  });
  it("rejects cleartext endpoints and credentials embedded in URLs", () => {
    expect(() =>
      prepare({ ...stored, adobeUrl: "http://connect.example.org" }, defaults),
    ).toThrow();
    expect(() => prepare({ ...stored, bbbUrl: "https://user@example.org" }, defaults)).toThrow();
    expect(() => prepare({ ...stored, adobeUrl: adobeUrl + "?password=test" }, defaults)).toThrow();
  });
});
