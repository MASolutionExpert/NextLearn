import { asciiDigits, nationalIdOf } from "@repo/shared";
import { ilike, or, sql } from "drizzle-orm";
import { users, userDetails, userNationalIds } from "src/storage/schema";

// For authorized account and enrollment selectors only. Callers must also apply their role scope.
export function matchesUser(keyword: string) {
  const query = keyword.trim();
  const pattern = "%" + query + "%";
  const id = nationalIdOf(query);
  const phone = asciiDigits(query).replace(/[ ()+-]/g, "");
  return or(
    ilike(users.email, pattern),
    sql`concat_ws(' ',${users.firstName},${users.lastName}) ilike ${pattern}`,
    id
      ? sql`exists(select 1 from ${userNationalIds} where ${userNationalIds.userId}=${users.id} and ${userNationalIds.tenantId}=${users.tenantId} and ${userNationalIds.nationalId}=${id})`
      : undefined,
    /^[0-9]{3,11}$/.test(phone)
      ? sql`exists(select 1 from ${userNationalIds} where ${userNationalIds.userId}=${users.id} and ${userNationalIds.phone} like ${"%" + phone + "%"})`
      : undefined,
    /^[0-9]{3,15}$/.test(phone)
      ? sql`exists(select 1 from ${userDetails} where ${userDetails.userId}=${users.id} and regexp_replace(translate(${userDetails.contactPhoneNumber},'۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩','01234567890123456789'),'[^0-9]','','g') like ${"%" + phone + "%"})`
      : undefined,
  );
}
