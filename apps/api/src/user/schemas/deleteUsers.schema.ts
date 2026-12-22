import { type Static, Type } from "@sinclair/typebox";

export const deleteUsersSchema = Type.Object({
  userIds: Type.Array(Type.String({ format: "uuid" }), { minItems: 1, uniqueItems: true }),
});

export type DeleteUsersSchema = Static<typeof deleteUsersSchema>;
