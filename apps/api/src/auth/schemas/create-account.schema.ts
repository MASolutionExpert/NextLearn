import { SUPPORTED_LANGUAGES } from "@repo/shared";
import { type Static, Type } from "@sinclair/typebox";

import { UUIDSchema } from "src/common";

import { passwordSchema } from "./password.schema";

export const createAccountSchema = Type.Object({
  nationalId: Type.String({ minLength: 10, maxLength: 10 }),
  email: Type.Optional(Type.Union([Type.String({ format: "email" }), Type.Literal("")])),
  phone: Type.String({ minLength: 10, maxLength: 24 }),
  firstName: Type.String({ minLength: 1, maxLength: 64 }),
  lastName: Type.String({ minLength: 1, maxLength: 64 }),
  password: passwordSchema,
  language: Type.Enum(SUPPORTED_LANGUAGES),
  formAnswers: Type.Optional(Type.Record(UUIDSchema, Type.Boolean())),
});

export type CreateAccountBody = Static<typeof createAccountSchema>;
