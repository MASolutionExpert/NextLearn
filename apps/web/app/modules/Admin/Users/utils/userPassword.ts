import { passwordSchema } from "~/modules/Dashboard/Settings/schema/password.schema";
export const validOptionalPassword = (v?: string) =>
  !v ||
  (passwordSchema.safeParse(v).success &&
    v.length <= 64 &&
    new TextEncoder().encode(v).length <= 72);
