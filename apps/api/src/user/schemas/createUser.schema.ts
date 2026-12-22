import { passwordSchema } from "src/auth/schemas/password.schema";
import { MAX_USER_NAME_LENGTH, SUPPORTED_LANGUAGES } from "@repo/shared";
import { type Static, Type } from "@sinclair/typebox";

import { UUIDSchema } from "src/common";

export const createUserSchema = Type.Object({
  nationalId: Type.String({ minLength: 10, maxLength: 10 }),
  email: Type.Optional(Type.Union([Type.String({ format: "email" }), Type.Literal("")])),
  phone: Type.String({ minLength: 10, maxLength: 24 }),
  password: Type.Optional(passwordSchema),
  firstName: Type.String({ minLength: 1, maxLength: MAX_USER_NAME_LENGTH }),
  lastName: Type.String({ minLength: 1, maxLength: MAX_USER_NAME_LENGTH }),
  roleSlugs: Type.Array(Type.String()),
  managedGroupIds: Type.Optional(Type.Array(UUIDSchema)),
  language: Type.Optional(Type.Enum(SUPPORTED_LANGUAGES)),
});

export type CreateUserBody = Static<typeof createUserSchema>;

export const importUserSchema = Type.Object({
  nationalId: Type.Optional(Type.String()),
  email: Type.Optional(Type.Union([Type.String({ format: "email" }), Type.Literal("")])),
  phone: Type.Optional(Type.String()),
  password: Type.Optional(Type.String()),
  firstName: Type.String(),
  lastName: Type.String(),
  roleSlugs: Type.Array(Type.String()),
  groups: Type.Optional(Type.Array(Type.String())),
  language: Type.Optional(Type.Enum(SUPPORTED_LANGUAGES)),
});

export const skippedUserImportSchema = Type.Object({
  email: Type.String(),
  reason: Type.String(),
});

export const importUserResponseSchema = Type.Object({
  importedUsersAmount: Type.Number(),
  skippedUsersAmount: Type.Number(),
  importedUsersList: Type.Array(Type.String()),
  skippedUsersList: Type.Array(skippedUserImportSchema),
});

export type ImportUser = Static<typeof importUserSchema>;
export type SkippedUserImport = Static<typeof skippedUserImportSchema>;
export type ImportUserResponse = Static<typeof importUserResponseSchema>;
