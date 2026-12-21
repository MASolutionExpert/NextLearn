import { nationalIdOf } from "@repo/shared";

describe("Iranian national identity", () => {
  it.each(["0499370899", "۰۴۹۹۳۷۰۸۹۹", "٠٤٩٩٣٧٠٨٩٩", " ۰499370899 "])(
    "normalizes %s without losing the zero",
    (value) => expect(nationalIdOf(value)).toBe("0499370899"),
  );
  it.each([
    "0684159415",
    "0499370898",
    "499370899",
    "00499370899",
    "04993-70899",
    "04 9370899",
    null,
    499370899,
    ...Array.from({ length: 10 }, (_, i) => String(i).repeat(10)),
  ])("rejects %s", (value) => expect(nationalIdOf(value)).toBeNull());
  it("accepts exactly one check digit for every remainder", () => {
    for (let i = 100000000; i < 100000011; i++) {
      const candidates = Array.from({ length: 10 }, (_, digit) => String(i) + digit);
      expect(candidates.filter(nationalIdOf)).toHaveLength(1);
    }
  });
});
