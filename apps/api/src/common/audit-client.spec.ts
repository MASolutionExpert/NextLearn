import { auditClient, describeClient, withAuditClient } from "./audit-client";
describe("request audit context", () => {
  it("keeps only an address and recognized client families", () => {
    expect(describeClient("::ffff:192.0.2.1", "Android 13 Chrome/120.0 private")).toEqual({
      ip: "192.0.2.1",
      device: "Android · Chrome",
    });
    expect(describeClient("not-an-ip", "unknown")).toEqual({ ip: null, device: null });
    expect(describeClient("2001:db8::1", "iPhone Safari/16").device).toBe("iOS / iPadOS · Safari");
  });
  it("isolates concurrent requests and rejects injected metadata", async () => {
    const payload = { __nlAuditClient: { ip: "spoof" }, action: "edit" };
    const addresses = ["192.0.2.1", "192.0.2.2"];
    const events = await Promise.all(
      addresses.map((address) =>
        auditClient.run(describeClient(address), async () => {
          await Promise.resolve();
          return withAuditClient(payload);
        }),
      ),
    );
    expect(events).toEqual(
      addresses.map((ip) => ({ action: "edit", __nlAuditClient: { ip, device: null } })),
    );
    expect(withAuditClient(payload)).toEqual({ action: "edit" });
  });
});
