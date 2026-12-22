import { BadRequestException, ConflictException } from "@nestjs/common";
import { nationalIdOf } from "@repo/shared";
import { userNationalIds } from "src/storage/schema";
import type { DatabasePg } from "src/common";

export function requireNationalId(value: unknown) {
  const code = nationalIdOf(value);
  if (!code) throw new BadRequestException("identity.invalid");
  return code;
}

type Membership = Pick<typeof userNationalIds.$inferInsert, "userId" | "tenantId"> & {
  nationalId: string;
  phone?: string;
};

export async function saveIdentities(db: DatabasePg, rows: Membership[], edit = false) {
  try {
    const insert = db.insert(userNationalIds).values(rows);
    if (edit && rows.length === 1) {
      await insert.onConflictDoUpdate({
        target: userNationalIds.userId,
        set: { nationalId: rows[0].nationalId },
      });
    } else {
      const saved = await insert.onConflictDoNothing().returning({ id: userNationalIds.userId });
      if (saved.length !== rows.length) throw new ConflictException("accessPhone.conflict");
    }
  } catch (error) {
    if ((error as { code?: string }).code === "23505")
      throw new ConflictException("accessPhone.conflict");
    throw error;
  }
}
