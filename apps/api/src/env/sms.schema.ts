import { Type, type Static } from "@sinclair/typebox";
export const SMS_KEY = "TENANT_KAVENEGAR";
const fields = {
  enabled: Type.Boolean(),
  sender: Type.String({ maxLength: 20, pattern: "^[0-9]*$" }),
  template: Type.String({ maxLength: 100, pattern: "^[a-zA-Z0-9-]*$" }),
};
const key = Type.Optional(
  Type.String({ minLength: 1, maxLength: 512, pattern: "^[a-zA-Z0-9-]+$" }),
);
export const smsInput = Type.Object(
  { ...fields, key, removeKey: Type.Optional(Type.Boolean()) },
  { additionalProperties: false },
);
export const smsView = Type.Object({ ...fields, hasKey: Type.Boolean() });
export const smsTest = Type.Object({ key }, { additionalProperties: false });
export const smsRecipient = Type.Object(
  { recipient: Type.String({ minLength: 10, maxLength: 24 }) },
  { additionalProperties: false },
);
export const smsResult = Type.Object({ ok: Type.Boolean() });
export const accountResult = Type.Object({ credit: Type.Number() });
export const sendResult = Type.Object({ messageId: Type.String(), status: Type.Number() });
export type SmsInput = Static<typeof smsInput>;
export type SmsTest = Static<typeof smsTest>;
export type SmsRecipient = Static<typeof smsRecipient>;
