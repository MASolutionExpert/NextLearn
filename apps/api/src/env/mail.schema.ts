import { Type, type Static } from "@sinclair/typebox";

const text = (maxLength: number) => Type.String({ maxLength, pattern: "^[^\\r\\n\\x00]*$" });
const fields = {
  mode: Type.Union([
    Type.Literal("inherit"),
    Type.Literal("disabled"),
    Type.Literal("smtp"),
    Type.Literal("ses"),
  ]),
  host: text(253),
  port: Type.Integer({ minimum: 1, maximum: 65535 }),
  tls: Type.Union([Type.Literal("tls"), Type.Literal("starttls")]),
  username: text(320),
  region: text(40),
  from: text(254),
  sender: text(100),
};
export const mailInput = Type.Object(
  {
    ...fields,
    password: Type.Optional(text(1024)),
    recipient: Type.Optional(Type.String({ format: "email", maxLength: 254 })),
  },
  { additionalProperties: false },
);
export const mailView = Type.Object({
  ...fields,
  hasPassword: Type.Boolean(),
  defaultAdapter: Type.String(),
});
export const mailResult = Type.Object({ ok: Type.Boolean() });
export type MailInput = Static<typeof mailInput>;
