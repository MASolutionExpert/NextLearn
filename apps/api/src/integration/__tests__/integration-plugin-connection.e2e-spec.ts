import { randomUUID, createHmac } from "node:crypto";
import { lookup } from "node:dns/promises";
import { createServer } from "node:http";

import { SYSTEM_ROLE_SLUGS } from "@repo/shared";
import { eq } from "drizzle-orm";
import request from "supertest";

import { EnvService } from "src/env/services/env.service";
import { InstallationSigningService } from "src/integration/installation-signing.service";
import { OutboxPublisher } from "src/outbox/outbox.publisher";
import { InstallationSettingsRepository } from "src/storage/db/installation-settings.repository";
import { TenantDbRunnerService } from "src/storage/db/tenant-db-runner.service";
import { tenants, secrets, outboxEvents, installationSettings } from "src/storage/schema";

import { createE2ETest } from "../../../test/create-e2e-test";
import { createSettingsFactory } from "../../../test/factory/settings.factory";
import { createUserFactory } from "../../../test/factory/user.factory";
import { cookieFor, truncateAllTables } from "../../../test/helpers/test-helpers";

import type { INestApplication } from "@nestjs/common";
import type { DatabasePg } from "src/common";

jest.mock("node:dns/promises", () => ({ lookup: jest.fn() }));

describe("plugin connection (e2e)", () => {
  beforeEach(() => {
    jest.mocked(lookup).mockResolvedValue([{ address: "93.184.216.34", family: 4 }] as never);
  });
  let app: INestApplication;
  let db: DatabasePg;
  let dbAdmin: DatabasePg;
  let userFactory: ReturnType<typeof createUserFactory>;
  let settingsFactory: ReturnType<typeof createSettingsFactory>;
  const password = "Password123@@";
  const uniqueTenantHost = (prefix: string) => `https://${prefix}-${randomUUID()}.local`;
  beforeAll(async () => {
    const context = await createE2ETest({ useDbProxy: true });
    app = context.app;
    db = context.db;
    dbAdmin = context.dbAdmin;
    userFactory = createUserFactory(dbAdmin);
    settingsFactory = createSettingsFactory(dbAdmin);
  });
  afterAll(async () => {
    if (app) await app.close();
  });
  beforeEach(async () => {
    await settingsFactory.create({ userId: null });
  });
  afterEach(async () => {
    await truncateAllTables(dbAdmin, db);
  });
  const createApiKey = async ({ isManaging }: { isManaging: boolean }) => {
    const admin = await userFactory
      .withCredentials({ password })
      .withAdminSettings(dbAdmin)
      .create({ role: SYSTEM_ROLE_SLUGS.ADMIN });
    const cookies = await cookieFor(admin, app);
    await dbAdmin.update(tenants).set({ isManaging }).where(eq(tenants.id, admin.tenantId));
    const response = await request(app.getHttpServer())
      .post("/api/integration/keys")
      .send({ name: "Test integration key" })
      .set("Cookie", cookies)
      .expect(201);
    return { admin, apiKey: response.body.data.key as string };
  };
  const register = (key: string, origin: string) =>
    request(app.getHttpServer())
      .put("/api/integration/entitlements/installation")
      .set("x-api-key", key)
      .send({ origin });

  it("returns admin contacts only to managing integrations and deduplicates threshold events", async () => {
    const { admin, apiKey } = await createApiKey({ isManaging: false });
    const alert = {
      eventId: randomUUID(),
      type: "entitlement.threshold_reached",
      feature: "voice_mentor",
      threshold: 80,
      usedSeconds: 80,
      totalSeconds: 100,
      occurredAt: new Date().toISOString(),
    };
    const deliver = () =>
      request(app.getHttpServer())
        .post(`/api/integration/tenants/${admin.tenantId}/entitlements/events`)
        .set("x-api-key", apiKey)
        .send(alert);
    await deliver().expect(404);
    await dbAdmin.update(tenants).set({ isManaging: true }).where(eq(tenants.id, admin.tenantId));
    await userFactory.create({ role: SYSTEM_ROLE_SLUGS.STUDENT });
    const result = await deliver().expect(200);
    expect(result.body.data.recipients).toEqual([
      { email: admin.email, language: expect.any(String) },
    ]);
    expect((await deliver().expect(200)).body).toEqual(result.body);
    expect(
      await dbAdmin
        .select()
        .from(outboxEvents)
        .where(eq(outboxEvents.eventType, "VoiceThresholdEvent")),
    ).toHaveLength(1);
  });

  it("pins the managing integration origin and rejects subsequent destination changes", async () => {
    const signer = app.get(InstallationSigningService);
    const origin = "https://control.test";
    const ordinary = await createApiKey({ isManaging: false });
    await register(ordinary.apiKey, origin).expect(404);
    expect(await signer.signVoiceSession("tenant", "user", "session")).toBeUndefined();
    expect(await signer.signVoiceAdminRequest("tenant", "capacity", "")).toBeUndefined();
    const managing = await createApiKey({ isManaging: true });
    for (const invalid of [
      "http://control.test",
      "https://control.test/path",
      "https://10.1.1.1",
      "https://name@control.test",
    ]) {
      await register(managing.apiKey, invalid).expect(400);
    }
    const [first, second] = await Promise.all([
      register(managing.apiKey, origin).expect(200),
      register(managing.apiKey, "https://CONTROL.test:443/").expect(200),
    ]);
    await register(managing.apiKey, "https://different.test").expect(409);
    expect((await signer.signVoiceAdminRequest("tenant", "summary", ""))?.origin).toBe(origin);
    expect(first.body.data).toEqual({
      version: 1,
      algorithm: "Ed25519",
      keyId: expect.any(String),
      publicKey: expect.any(String),
    });
    expect(second.body.data).toEqual(first.body.data);
  });
  it("enforces a single settings row and supports an existing unregistered installation", async () => {
    await dbAdmin.insert(installationSettings).values({});
    await expect(
      dbAdmin.insert(installationSettings).values({ singleton: false }),
    ).rejects.toMatchObject({ code: "23514" });
    await expect(dbAdmin.insert(installationSettings).values({})).rejects.toMatchObject({
      code: "23505",
    });
    const signer = app.get(InstallationSigningService);
    expect(await signer.signVoiceSession("tenant", "user", "session")).toBeUndefined();
    const identity = await signer.discovery();
    expect(await signer.signVoiceAdminRequest("tenant", "summary", "")).toBeUndefined();
    expect(await signer.register("https://control.test")).toEqual(identity);
    expect(await dbAdmin.select().from(installationSettings)).toHaveLength(1);
  });

  it("reuses the signing identity and detects tampering and rotation across replicas", async () => {
    const signer = app.get(InstallationSigningService);
    const replica = new InstallationSigningService(new InstallationSettingsRepository(dbAdmin));
    const origin = "https://control.test";
    const original = await signer.register(origin);
    expect(await replica.discovery()).toEqual(original);
    const first = await signer.signVoiceAdminRequest("tenant", "summary", "");
    const second = await signer.signVoiceAdminRequest("tenant", "summary", "");
    expect(first?.keyId).toBe(original.keyId);
    expect(second?.keyId).toBe(original.keyId);
    expect(first?.headers["X-Voice-Proof"]).not.toBe(second?.headers["X-Voice-Proof"]);

    const singleton = eq(installationSettings.singleton, true);
    const [stored] = await dbAdmin.select().from(installationSettings).where(singleton);
    if (!stored.encryptedSigningKey) throw new Error("Missing signing key");
    const bytes = Buffer.from(stored.encryptedSigningKey, "base64");
    bytes[bytes.length - 1] ^= 1;
    await dbAdmin
      .update(installationSettings)
      .set({ encryptedSigningKey: bytes.toString("base64") })
      .where(singleton);
    await expect(signer.signVoiceSession("tenant", "user", "session")).rejects.toThrow();

    await dbAdmin.update(installationSettings).set({ encryptedSigningKey: null }).where(singleton);
    const replacement = await replica.discovery();
    expect(replacement.keyId).not.toBe(original.keyId);
    expect(await signer.signVoiceAdminRequest("tenant", "summary", "")).toMatchObject({
      origin,
      keyId: replacement.keyId,
    });
    expect(await signer.discovery()).toEqual(replacement);
  });

  it("keeps a single winner when two destinations register concurrently", async () => {
    const managing = await createApiKey({ isManaging: true });
    const results = await Promise.all(
      ["https://first.test", "https://second.test"].map((origin) =>
        register(managing.apiKey, origin),
      ),
    );
    expect(results.map((result) => result.status).sort()).toEqual([200, 409]);
  });
});
