import { randomUUID } from "node:crypto";
import { SYSTEM_ROLE_SLUGS } from "@repo/shared";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import hashPassword from "../src/common/helpers/hashPassword";
import {
  DEFAULT_ADMIN_SETTINGS,
  DEFAULT_GLOBAL_SETTINGS,
} from "../src/settings/constants/settings.constants";
import { settingsToJSONBuildObject } from "../src/utils/settings-to-json-build-object";
import { assignSystemRoleToUser, seedSystemRolesForTenant } from "../src/seed/seed-helpers";
import {
  credentials,
  courses,
  settings,
  tenants,
  userDetails,
  userNationalIds,
  userOnboarding,
  users,
} from "../src/storage/schema";
import type { DatabasePg } from "../src/common";

async function bootstrap() {
  const {
    DATABASE_URL,
    CORS_ORIGIN,
    NL_ADMIN_EMAIL: email,
    NL_ADMIN_PASSWORD: password,
  } = process.env;
  if (!DATABASE_URL || !CORS_ORIGIN || !email || !password || password.length < 20) {
    throw new Error("Missing database, origin, admin email or strong initial password");
  }
  const client = postgres(DATABASE_URL, { max: 1 });
  try {
    await drizzle(client).transaction(async (tx) => {
      const db = tx as unknown as DatabasePg;
      await db.execute(sql`select pg_advisory_xact_lock(804311)`);
      // Migration 0081 provisions a placeholder even in a fresh database.
      const rows = await db.select().from(tenants).limit(2);
      if (
        rows.length !== 1 ||
        rows[0].host !== "legacy.local" ||
        rows[0].isManaging ||
        (await db.select({ id: users.id }).from(users).limit(1)).length ||
        (await db.select({ id: courses.id }).from(courses).limit(1)).length
      ) {
        throw new Error("Bootstrap requires a freshly migrated database");
      }
      const tenantId = rows[0].id;
      await db
        .update(tenants)
        .set({ host: CORS_ORIGIN, name: "NextLearn", isManaging: true })
        .where(eq(tenants.id, tenantId));
      await seedSystemRolesForTenant(db, tenantId);
      const userId = randomUUID();
      const now = new Date().toISOString();
      await db.insert(users).values({
        id: userId,
        tenantId,
        email,
        firstName: "NextLearn",
        lastName: "Admin",
        createdAt: now,
        updatedAt: now,
      });
      await db.insert(userNationalIds).values({ userId, tenantId, bootstrap: true });
      await db.insert(credentials).values({
        id: randomUUID(),
        userId,
        tenantId,
        password: await hashPassword(password),
        requiresPasswordChange: true,
        createdAt: now,
        updatedAt: now,
      });
      await db.insert(userDetails).values({ userId, tenantId, contactEmail: email });
      await assignSystemRoleToUser(db, userId, tenantId, SYSTEM_ROLE_SLUGS.ADMIN);
      await db.insert(userOnboarding).values({ userId, tenantId });
      const globalSettings = settingsToJSONBuildObject({
        ...DEFAULT_GLOBAL_SETTINGS,
        inviteOnlyRegistration: true,
      });
      const updated = await db
        .update(settings)
        .set({ settings: globalSettings })
        .where(eq(settings.tenantId, tenantId))
        .returning({ id: settings.id });
      if (!updated.length) await db.insert(settings).values({ tenantId, settings: globalSettings });
      await db
        .insert(settings)
        .values({ tenantId, userId, settings: settingsToJSONBuildObject(DEFAULT_ADMIN_SETTINGS) });
    });
  } finally {
    await client.end();
  }
}
bootstrap().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
