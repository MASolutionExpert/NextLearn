import { Type, type Static } from "@sinclair/typebox";
import { UUIDSchema } from "src/common";
const nullableString = Type.Union([Type.String(), Type.Null()]);
const nullableUUID = Type.Union([UUIDSchema, Type.Null()]);
export const learningFactSchema = Type.Object({
  courseId: UUIDSchema,
  id: Type.String(),
  revision: Type.Integer(),
  subjectId: UUIDSchema,
  kind: Type.Literal("course"),
  resourceId: UUIDSchema,
  learningStateId: nullableUUID,
  occurredAt: Type.String(),
  validUntil: nullableString,
  outcome: Type.Enum({ PASSED: "passed", FAILED: "failed", REVOKED: "revoked" }),
});

export type LearningFact = Static<typeof learningFactSchema>;
