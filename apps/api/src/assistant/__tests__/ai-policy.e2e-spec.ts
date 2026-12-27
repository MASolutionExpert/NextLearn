import { SYSTEM_ROLE_SLUGS, PERMISSIONS } from "@repo/shared";
import { eq } from "drizzle-orm";
import request from "supertest";
import { DB, DB_ADMIN } from "src/storage/db/db.providers";
import { tenants } from "src/storage/schema";
import { createE2ETest } from "../../../test/create-e2e-test";
import { createCourseEnrollmentHelpers } from "../../../test/helpers/course-enrollment";
import type { DatabasePg } from "src/common";

describe("AI access policy", () => {
  let e: Awaited<ReturnType<typeof createE2ETest>>;
  let enrollment: ReturnType<typeof createCourseEnrollmentHelpers>;
  beforeAll(async () => {
    e = await createE2ETest({ useDbProxy: true, manualAutomationEmails: true });
    const db: DatabasePg = e.app.get(DB);
    const admin: DatabasePg = e.app.get(DB_ADMIN);
    await admin.update(tenants).set({ isManaging: true }).where(eq(tenants.id, e.defaultTenantId));
    enrollment = createCourseEnrollmentHelpers({
      app: e.app,
      db,
      runInTenant: (fn) => e.runAsTenant(e.defaultTenantId, fn),
    });
  });
  afterAll(async () => {
    await e?.app.close();
  });
  it.each([
    SYSTEM_ROLE_SLUGS.STUDENT,
    SYSTEM_ROLE_SLUGS.TRAINER,
    SYSTEM_ROLE_SLUGS.CONTENT_CREATOR,
    SYSTEM_ROLE_SLUGS.ADMIN,
  ])("checks %s on a managing tenant", async (role) => {
    const { cookies } = await enrollment.arrangeSignedInUser(role);
    const api = request(e.app.getHttpServer());
    const allowed = role === SYSTEM_ROLE_SLUGS.ADMIN;
    await api
      .get("/api/assistant/availability")
      .set("Cookie", cookies)
      .expect(allowed ? 200 : 403);
    const me = await api.get("/api/auth/current-user").set("Cookie", cookies).expect(200);
    expect(me.body.data.permissions.includes(PERMISSIONS.AI_USE)).toBe(allowed);
    if (!allowed) {
      await api
        .post("/api/lesson/beta-create-lesson/ai")
        .set("Cookie", cookies)
        .send({})
        .expect(403);
      await api
        .post("/api/helpdesk/search")
        .set("Cookie", cookies)
        .send({ mode: "hybrid" })
        .expect(403);
    }
  });
});
