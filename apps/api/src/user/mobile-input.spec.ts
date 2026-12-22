import { importedNationalId, mobileOf, nationalIdOf } from "@repo/shared";

describe("Iranian account import", () => {
  it.each(["۹۱۲۱۲۳۴۵۶۷", "09121234567", "+98 912-123-4567", "٠٩١٢١٢٣٤٥٦٧"])(
    "normalizes %s",
    (input) => expect(mobileOf(input)).toBe("09121234567"),
  );
  it.each(["", "0912", "0099121234567", "91212345678", "abc9121234567", null])(
    "rejects malformed numbers",
    (v) => expect(mobileOf(v)).toBeNull(),
  );
  it("recovers zeros only during import", () => {
    expect(importedNationalId("۴۹۹۳۷۰۸۹۹")).toBe("0499370899");
    expect(nationalIdOf("۴۹۹۳۷۰۸۹۹")).toBeNull();
    expect(importedNationalId("499370898")).toBeNull();
    expect(importedNationalId("000000")).toBeNull();
  });
});
