import { faker } from "@faker-js/faker";
import { nationalIdOf, SYSTEM_ROLE_SLUGS, type SystemRoleSlug } from "@repo/shared";
import { Factory } from "fishery";

import { sql } from "drizzle-orm";
import hashPassword from "../../src/common/helpers/hashPassword";
import { credentials, userNationalIds, userOnboarding, users } from "../../src/storage/schema";
import { assignSystemRoleToUserInTests } from "../helpers/permission-role-helpers";
import { ensureTenant } from "../helpers/tenant-helpers";

import { createSettingsFactory } from "./settings.factory";

import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type { DatabasePg } from "src/common";

type User = InferSelectModel<typeof users>;
type Credential = InferInsertModel<typeof credentials>;
export type UserWithCredentials = User & { credentials?: Credential };
type UserFactoryAttributes = UserWithCredentials & { roleSlug?: SystemRoleSlug; role?: string };

const mapRoleToRoleSlug = (role?: string): SystemRoleSlug => {
  switch (role) {
    case "admin":
      return SYSTEM_ROLE_SLUGS.ADMIN;
    case "content_creator":
      return SYSTEM_ROLE_SLUGS.CONTENT_CREATOR;
    case "trainer":
      return SYSTEM_ROLE_SLUGS.TRAINER;
    default:
      return SYSTEM_ROLE_SLUGS.STUDENT;
  }
};

// A valid Iranian national ID for a test person, unique per call.
let nationalIdCounter = 0;
export const fakeNationalId = () => {
  const base = String(100000000 + ++nationalIdCounter).padStart(9, "0");
  const sum = base.split("").reduce((total, digit, index) => total + Number(digit) * (10 - index), 0);
  const remainder = sum % 11;
  const check = remainder < 2 ? remainder : 11 - remainder;
  const code = nationalIdOf(base + check);
  if (!code) throw new Error("fakeNationalId produced an invalid ID");
  return code;
};

let mobileCounter = 0;
export const fakeMobile = () => `09${String(100000000 + ++mobileCounter).padStart(9, "0")}`;

export const credentialFactory = Factory.define<Credential>(() => ({
  id: faker.string.uuid(),
  userId: faker.string.uuid(),
  password: faker.internet.password(),
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  tenantId: undefined as unknown as string,
}));

class UserFactory extends Factory<UserFactoryAttributes> {
  withCredentials(credential: { password: string }) {
    return this.associations({
      credentials: credentialFactory.build(credential),
    });
  }

  withAdminRole() {
    return this.associations({
      roleSlug: SYSTEM_ROLE_SLUGS.ADMIN,
    });
  }

  withAdminSettings(db: DatabasePg) {
    return this.associations({ roleSlug: SYSTEM_ROLE_SLUGS.ADMIN }).afterCreate(async (user) => {
      const settingsFactory = createSettingsFactory(db, user.id, true);
      await settingsFactory.create();
      return user;
    });
  }

  withUserSettings(db: DatabasePg) {
    return this.associations({ roleSlug: SYSTEM_ROLE_SLUGS.STUDENT }).afterCreate(async (user) => {
      const settingsFactory = createSettingsFactory(db, user.id, false);
      await settingsFactory.create();
      return user;
    });
  }

  withContentCreatorSettings(db: DatabasePg) {
    return this.associations({ roleSlug: SYSTEM_ROLE_SLUGS.CONTENT_CREATOR }).afterCreate(
      async (user) => {
        const settingsFactory = createSettingsFactory(db, user.id, false);
        await settingsFactory.create();
        return user;
      },
    );
  }

  withTrainerSettings(db: DatabasePg) {
    return this.associations({ roleSlug: SYSTEM_ROLE_SLUGS.TRAINER }).afterCreate(async (user) => {
      const settingsFactory = createSettingsFactory(db, user.id, false);
      await settingsFactory.create();
      return user;
    });
  }
}

export const createUserFactory = (db: DatabasePg) => {
  return UserFactory.define(({ onCreate, associations, transientParams }) => {
    onCreate(async (user) => {
      const tenantId = await ensureTenant(db, user.tenantId);
      const associatedRoleSlug = associations.roleSlug as SystemRoleSlug | undefined;
      const roleSlug =
        user.roleSlug ??
        associatedRoleSlug ??
        mapRoleToRoleSlug(user.role) ??
        (transientParams.roleSlug as SystemRoleSlug | undefined) ??
        SYSTEM_ROLE_SLUGS.STUDENT;

      // Wrap creation in one transaction so the deferred require_user_identity
      // trigger sees the national ID row at commit time.
      return db.transaction(async (trx) => {
        await trx.execute(sql`SELECT set_config('app.tenant_id', ${tenantId}, true)`);
        const [inserted] = await trx
          .insert(users)
          .values({
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
            archived: user.archived,
            avatarReference: user.avatarReference,
            deletedAt: user.deletedAt,
            tenantId,
          })
          .returning();

        await trx.insert(userOnboarding).values({ userId: inserted.id, tenantId });
        await trx
          .insert(userNationalIds)
          .values({ userId: inserted.id, tenantId, nationalId: fakeNationalId(), phone: fakeMobile() });
        await assignSystemRoleToUserInTests(trx, inserted.id, tenantId, roleSlug);

        if (associations.credentials) {
          const [insertedCredential] = await trx
            .insert(credentials)
            .values({
              ...associations.credentials,
              password: await hashPassword(associations.credentials.password),
              userId: inserted.id,
              tenantId,
            })
            .returning();

          return {
            ...inserted,
            credentials: {
              ...insertedCredential,
              password: associations.credentials.password,
            },
          };
        }

        return inserted;
      });
    });

    return {
      id: faker.string.uuid(),
      email: faker.internet.email(),
      firstName: faker.person.firstName(),
      lastName: faker.person.lastName(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      roleSlug: SYSTEM_ROLE_SLUGS.STUDENT,
      archived: false,
      avatarReference: null,
      deletedAt: null,
      tenantId: faker.string.uuid(),
    };
  });
};
