import { LiveTrainingSessionsService } from "./live-training-sessions.service";

function fixture() {
  const grant = jest.fn().mockResolvedValue({ token: "test", url: "wss://test.invalid" });
  const db = {
    execute: jest
      .fn()
      .mockResolvedValue([
        {
          id: "training",
          max: 2,
          webinar: true,
          settings: { viewerPermissions: { microphoneEnabled: true, cameraEnabled: true } },
        },
      ]),
  };
  const count = jest.fn().mockResolvedValue(0);
  const service: LiveTrainingSessionsService = Object.assign(
    Object.create(LiveTrainingSessionsService.prototype),
    {
      db,
      settingsService: { getGlobalSettings: async () => ({ liveTrainingEnabled: true }) },
      liveTrainingSessionsRepository: {
        getCurrentSessionRow: async () => ({ id: "session", status: "active" }),
        getSessionRoomRow: async () => ({ livekitRoomName: "room" }),
      },
      liveKitService: { createParticipantToken: grant, getParticipantCount: count },
      env: { conference: async () => ({ livekit: true }) },
    },
  );
  return { service, grant, db, count };
}

describe("Standalone guest admissions", () => {
  it("uses a separate identity and never grants publishing rights in a webinar", async () => {
    const { service, grant } = fixture();
    await service.guest("test", "مهمان");
    await service.guest("test", "مهمان");
    expect(grant).toHaveBeenCalledWith(
      expect.objectContaining({
        identity: expect.stringMatching(/^guest-/),
        canPublishScreenShare: false,
        canPublishVideo: false,
        canPublishAudio: false,
        roomName: "room",
        ttlSeconds: 120,
      }),
    );
    expect(grant.mock.calls[0][0].identity).not.toBe(grant.mock.calls[1][0].identity);
  });
  it("rejects malformed names before attempting admission", async () => {
    const { service, db } = fixture();
    for (const name of [" ", "x".repeat(65), "<admin>", "a\nadmin", "x\u202e"]) {
      await expect(service.guest("test", name)).rejects.toThrow();
    }
    expect(db.execute).not.toHaveBeenCalled();
  });
  it("does not grant access for missing invites or full rooms", async () => {
    const { service, grant, db, count } = fixture();
    db.execute.mockResolvedValueOnce([]);
    await expect(service.guest("test", "Participant")).rejects.toThrow();
    count.mockResolvedValueOnce(2);
    await expect(service.guest("test", "Participant")).rejects.toThrow();
    expect(grant).not.toHaveBeenCalled();
  });
});
