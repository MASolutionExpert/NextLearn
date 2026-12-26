import { matchesUser } from "src/common/helpers/matchesUser";
import { userNationalIds } from "src/storage/schema";
import { Inject, Injectable } from "@nestjs/common";
import { SYSTEM_ROLE_SLUGS, type SupportedLanguages } from "@repo/shared";
import { and, count, eq, getTableColumns, inArray, isNull, sql, type SQL } from "drizzle-orm";
import { alias, type AnyPgColumn } from "drizzle-orm/pg-core";

import { DatabasePg, type UUIDType } from "src/common";
import { getGroupFilterConditions } from "src/common/helpers/getGroupFilterConditions";
import { getSortOptions } from "src/common/helpers/getSortOptions";
import { getGroupManagerCourseScopeCondition } from "src/common/permissions/group-manager-scope.utils";
import { LocalizationService } from "src/localization/localization.service";
import { DB } from "src/storage/db/db.providers";
import {
  courses,
  credentials,
  groupManagerGroups,
  groups,
  groupUsers,
  permissionRoles,
  permissionUserRoles,
  tenants,
  userDetails,
  userExternalIdentities,
  users,
} from "src/storage/schema";
import {
  UserSortFields,
  type UserSortField,
  type UsersFilterSchema,
} from "src/user/schemas/userQuery";

import type { CurrentUserType } from "src/common/types/current-user.type";
import type { LocalizedGroup } from "src/group/group.types";
import type {
  AnonymizedUserIdentity,
  UserFieldUpdates,
  UserInsert,
  UserListQuery,
} from "src/user/types/user-persistence.types";

@Injectable()
export class UserRepository {
  constructor(
    @Inject(DB) private readonly db: DatabasePg,
    private readonly localizationService: LocalizationService,
  ) {}

  async directory(tenantId: UUIDType, page: number, roles: string[], keyword?: string) {
    // Restrict before pagination. A privileged secondary role always excludes the account.
    const assignments = this.db
      .select({
        id: permissionUserRoles.userId,
        role: sql<string>`min(${permissionRoles.slug})`.as("directory_role"),
      })
      .from(permissionUserRoles)
      .innerJoin(
        permissionRoles,
        and(
          eq(permissionRoles.id, permissionUserRoles.roleId),
          eq(permissionRoles.tenantId, tenantId),
        ),
      )
      .where(eq(permissionUserRoles.tenantId, tenantId))
      .groupBy(permissionUserRoles.userId)
      .having(sql`count(*)=1`)
      .as("assignments");
    return this.db
      .select({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
        role: assignments.role,
        synced: sql<boolean>`exists(select 1 from ${userExternalIdentities} where ${userExternalIdentities.userId}=${users.id})`,
      })
      .from(users)
      .innerJoin(assignments, eq(users.id, assignments.id))
      .where(
        and(
          eq(users.tenantId, tenantId),
          eq(users.archived, false),
          isNull(users.deletedAt),
          inArray(assignments.role, roles),
          keyword?.trim() ? matchesUser(keyword) : undefined,
        ),
      )
      .orderBy(users.firstName, users.lastName, users.id)
      .limit(51)
      .offset((page - 1) * 50);
  }
  async lockDirectoryTarget(id: UUIDType, tenantId: UUIDType, trx: DatabasePg) {
    const [target] = await trx
      .select({ id: users.id })
      .from(users)
      .where(
        and(
          eq(users.id, id),
          eq(users.tenantId, tenantId),
          eq(users.archived, false),
          isNull(users.deletedAt),
        ),
      )
      .for("update");
    if (!target) return false;
    await trx
      .select({ id: permissionUserRoles.userId })
      .from(permissionUserRoles)
      .where(eq(permissionUserRoles.userId, id))
      .for("update");
    const [synced] = await trx
      .select({ id: userExternalIdentities.userId })
      .from(userExternalIdentities)
      .where(eq(userExternalIdentities.userId, id))
      .limit(1);
    return !synced;
  }

  async findUsersPage(
    { filters, sort, page, perPage }: UserListQuery,
    scope?: { tenantId: UUIDType; roles: string[] },
  ) {
    const { sortOrder, sortedField } = getSortOptions(sort);

    return this.db
      .select({
        ...getTableColumns(users),
        roleSlugs: sql<
          string[]
        >`COALESCE(json_agg(DISTINCT ${permissionRoles.slug}) FILTER (WHERE ${permissionRoles.slug} IS NOT NULL), '[]')`.as(
          "roleSlugs",
        ),
        groups: sql<LocalizedGroup[]>`COALESCE(json_agg(DISTINCT jsonb_build_object('id', ${
          groups.id
        }, 'name', ${this.localizationService.getLocalizedSqlField(
          groups.name,
          undefined,
          groups,
        )})) FILTER (WHERE ${groups.id} IS NOT NULL), '[]')`.as("groups"),
        isDirectoryManaged: sql<boolean>`bool_or(${userExternalIdentities.id} IS NOT NULL)`.as(
          "isDirectoryManaged",
        ),
        isRoleOverridden:
          sql<boolean>`COALESCE(bool_or(${userExternalIdentities.rolesOverridden}), false)`.as(
            "isRoleOverridden",
          ),
      })
      .from(users)
      .leftJoin(userExternalIdentities, eq(users.id, userExternalIdentities.userId))
      .leftJoin(
        permissionUserRoles,
        and(
          eq(users.id, permissionUserRoles.userId),
          eq(users.tenantId, permissionUserRoles.tenantId),
        ),
      )
      .leftJoin(
        permissionRoles,
        and(
          eq(permissionRoles.id, permissionUserRoles.roleId),
          eq(permissionRoles.tenantId, permissionUserRoles.tenantId),
        ),
      )
      .leftJoin(groupUsers, eq(users.id, groupUsers.userId))
      .leftJoin(groups, eq(groupUsers.groupId, groups.id))
      .where(and(...this.buildUserListConditions(filters, scope)))
      .groupBy(users.id)
      .orderBy(sortOrder(this.getUserListSortColumn(sortedField)), users.id)
      .limit(perPage)
      .offset((page - 1) * perPage);
  }

  async countUsers(filters: UsersFilterSchema, scope?: { tenantId: UUIDType; roles: string[] }) {
    const [{ totalItems }] = await this.db
      .select({ totalItems: count() })
      .from(users)
      .where(and(...this.buildUserListConditions(filters, scope)));

    return totalItems;
  }

  async getMemberNationalId(id: UUIDType, tenantId: UUIDType) {
    const [identity] = await this.db
      .select({ nationalId: userNationalIds.nationalId })
      .from(userNationalIds)
      .where(and(eq(userNationalIds.userId, id), eq(userNationalIds.tenantId, tenantId)));
    return identity?.nationalId ?? undefined;
  }
  async findUserWithGroupsById(
    userId: UUIDType,
    language: SupportedLanguages | undefined,
    dbInstance: DatabasePg = this.db,
  ) {
    const managedGroup = alias(groups, "managed_group");

    const [user] = await dbInstance
      .select({
        ...getTableColumns(users),
        phone: sql<
          string | null
        >`(select ${userNationalIds.phone} from ${userNationalIds} where ${userNationalIds.userId}=${users.id})`,
        hasNationalId: sql<boolean>`exists(select 1 from ${userNationalIds} where ${userNationalIds.userId}=${users.id} and ${userNationalIds.nationalId} is not null)`,
        groups: sql<LocalizedGroup[]>`COALESCE(json_agg(DISTINCT jsonb_build_object('id', ${
          groups.id
        }, 'name', ${this.localizationService.getLocalizedSqlField(
          groups.name,
          language,
          groups,
        )})) FILTER (WHERE ${groups.id} IS NOT NULL), '[]')`.as("groups"),
        managedGroups: sql<LocalizedGroup[]>`COALESCE(json_agg(DISTINCT jsonb_build_object('id', ${
          managedGroup.id
        }, 'name', ${this.localizationService.getLocalizedSqlField(
          managedGroup.name,
          language,
          groups,
          "managed_group",
        )})) FILTER (WHERE ${managedGroup.id} IS NOT NULL), '[]')`.as("managedGroups"),
        requiresPasswordChange:
          sql<boolean>`COALESCE(bool_or(${credentials.requiresPasswordChange}), false)`.as(
            "requiresPasswordChange",
          ),
        isDirectoryManaged: sql<boolean>`bool_or(${userExternalIdentities.id} IS NOT NULL)`.as(
          "isDirectoryManaged",
        ),
        isRoleOverridden:
          sql<boolean>`COALESCE(bool_or(${userExternalIdentities.rolesOverridden}), false)`.as(
            "isRoleOverridden",
          ),
      })
      .from(users)
      .leftJoin(credentials, eq(users.id, credentials.userId))
      .leftJoin(userExternalIdentities, eq(users.id, userExternalIdentities.userId))
      .leftJoin(groupUsers, eq(users.id, groupUsers.userId))
      .leftJoin(groups, eq(groupUsers.groupId, groups.id))
      .leftJoin(groupManagerGroups, eq(users.id, groupManagerGroups.managerUserId))
      .leftJoin(managedGroup, eq(groupManagerGroups.groupId, managedGroup.id))
      .where(and(eq(users.id, userId), isNull(users.deletedAt)))
      .groupBy(users.id);

    return user;
  }

  async findUserProfile(userId: UUIDType, includeContactDetails: boolean) {
    const [profile] = await this.db
      .select({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        avatarReference: users.avatarReference,
        description: userDetails.description,
        contactEmail: includeContactDetails ? userDetails.contactEmail : sql<null>`NULL`,
        contactPhone: includeContactDetails ? userDetails.contactPhoneNumber : sql<null>`NULL`,
        jobTitle: userDetails.jobTitle,
      })
      .from(users)
      .leftJoin(userDetails, eq(userDetails.userId, users.id))
      .where(and(eq(users.id, userId), isNull(users.deletedAt)));

    return profile;
  }

  async findCourseAuthoredInManagerScope(authorId: UUIDType, groupManager: CurrentUserType) {
    const [course] = await this.db
      .select({ id: courses.id })
      .from(courses)
      .where(
        and(
          eq(courses.authorId, authorId),
          getGroupManagerCourseScopeCondition(groupManager, courses.id, []),
        ),
      )
      .limit(1);

    return course;
  }

  async findActiveUserById(userId: UUIDType, dbInstance: DatabasePg = this.db) {
    const [user] = await dbInstance
      .select()
      .from(users)
      .where(and(eq(users.id, userId), isNull(users.deletedAt)));

    return user;
  }

  async findActiveUserByEmail(email: string) {
    if (!email?.trim()) return undefined;
    const [user] = await this.db
      .select()
      .from(users)
      .where(and(eq(users.email, email), isNull(users.deletedAt)));

    return user;
  }

  /** Deleted users count too: their anonymized email is unique, but the original row stays. */
  async findUserIdByEmail(email: string, dbInstance: DatabasePg = this.db) {
    if (!email?.trim()) return undefined;
    const [user] = await dbInstance
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    return user;
  }

  async findActiveUsersByIds(userIds: UUIDType[]) {
    if (!userIds.length) return [];

    return this.db
      .select({ id: users.id, tenantId: users.tenantId })
      .from(users)
      .where(and(inArray(users.id, userIds), isNull(users.deletedAt)));
  }

  async findUnarchivedActiveUserIds(userIds: UUIDType[]) {
    if (!userIds.length) return [];

    return this.db
      .select({ id: users.id })
      .from(users)
      .where(and(inArray(users.id, userIds), eq(users.archived, false), isNull(users.deletedAt)));
  }

  async lockRemovalTargets(userIds: UUIDType[], tenantId: UUIDType, trx: DatabasePg) {
    return trx
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.tenantId, tenantId), inArray(users.id, userIds), isNull(users.deletedAt)))
      .orderBy(users.id)
      .for("update");
  }

  async hasAdministrator(userIds: UUIDType[], tenantId: UUIDType, trx: DatabasePg) {
    const [row] = await trx
      .select({ id: permissionUserRoles.userId })
      .from(permissionUserRoles)
      .innerJoin(
        permissionRoles,
        and(
          eq(permissionRoles.id, permissionUserRoles.roleId),
          eq(permissionRoles.tenantId, tenantId),
        ),
      )
      .where(
        and(
          eq(permissionUserRoles.tenantId, tenantId),
          inArray(permissionUserRoles.userId, userIds),
          eq(permissionRoles.slug, SYSTEM_ROLE_SLUGS.ADMIN),
        ),
      )
      .limit(1);
    return !!row;
  }

  async insertUser(user: UserInsert, dbInstance: DatabasePg = this.db) {
    const [createdUser] = await dbInstance.insert(users).values(user).returning();

    return createdUser;
  }

  async updateUser(userId: UUIDType, updates: UserFieldUpdates, dbInstance: DatabasePg = this.db) {
    const [updatedUser] = await dbInstance
      .update(users)
      .set(updates)
      .where(eq(users.id, userId))
      .returning();

    return updatedUser;
  }

  async archiveUsers(userIds: UUIDType[], dbInstance: DatabasePg = this.db) {
    if (!userIds.length) return [];

    return dbInstance
      .update(users)
      .set({ archived: true })
      .where(inArray(users.id, userIds))
      .returning();
  }

  async softDeleteUser(
    userId: UUIDType,
    anonymizedIdentity: AnonymizedUserIdentity,
    dbInstance: DatabasePg = this.db,
  ) {
    const [deletedUser] = await dbInstance
      .update(users)
      .set({ ...anonymizedIdentity, deletedAt: sql`NOW()` })
      .where(eq(users.id, userId))
      .returning();

    return deletedUser;
  }

  async findTenantHost(tenantId: UUIDType, dbInstance: DatabasePg = this.db) {
    const [tenant] = await dbInstance
      .select({ host: tenants.host })
      .from(tenants)
      .where(eq(tenants.id, tenantId));

    return tenant?.host;
  }

  private buildUserListConditions(
    filters: UsersFilterSchema,
    scope?: { tenantId: UUIDType; roles: string[] },
  ) {
    const conditions: (SQL | undefined)[] = [isNull(users.deletedAt)];

    if (scope) {
      // Apply the directory scope to the count and rows before pagination or search.
      const allowed = this.db
        .select({ id: permissionUserRoles.userId })
        .from(permissionUserRoles)
        .innerJoin(
          permissionRoles,
          and(
            eq(permissionRoles.id, permissionUserRoles.roleId),
            eq(permissionRoles.tenantId, scope.tenantId),
          ),
        )
        .where(eq(permissionUserRoles.tenantId, scope.tenantId))
        .groupBy(permissionUserRoles.userId)
        .having(sql`count(*)=1 and bool_and(${inArray(permissionRoles.slug, scope.roles)})`);
      conditions.push(
        eq(users.tenantId, scope.tenantId),
        eq(users.archived, false),
        inArray(users.id, allowed),
      );
    }
    if (filters.keyword) {
      conditions.push(matchesUser(filters.keyword));
    }

    if (filters.archived !== undefined) {
      conditions.push(eq(users.archived, filters.archived));
    }

    if (filters.roleSlug) {
      conditions.push(sql`
        EXISTS (
          SELECT 1
          FROM ${permissionUserRoles}
          INNER JOIN ${permissionRoles}
            ON ${permissionRoles.id} = ${permissionUserRoles.roleId}
           AND ${permissionRoles.tenantId} = ${permissionUserRoles.tenantId}
          WHERE ${permissionUserRoles.userId} = ${users.id}
            AND ${permissionRoles.slug} = ${filters.roleSlug}
        )
      `);
    }

    if (filters.groups?.length) {
      conditions.push(getGroupFilterConditions(filters.groups));
    }

    return conditions;
  }

  /** Sorting by group name is accepted by the schema but falls back to the first name. */
  private getUserListSortColumn(sortedField: UserSortField) {
    // Sort multi-group users by their alphabetically first localized group.
    if (sortedField === UserSortFields.groupName) {
      const name = this.localizationService.getLocalizedSqlField(groups.name, undefined, groups);
      return sql<string>`min(${name})`;
    }
    const sortColumns: Partial<Record<UserSortField, AnyPgColumn>> = {
      [UserSortFields.firstName]: users.firstName,
      [UserSortFields.lastName]: users.lastName,
      [UserSortFields.email]: users.email,
      [UserSortFields.createdAt]: users.createdAt,
    };

    return sortColumns[sortedField] ?? users.firstName;
  }
}
