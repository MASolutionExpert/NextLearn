/** Preserve leading zeroes. A valid checksum does not prove ownership. */
export function asciiDigits(value: string) {
  return value.replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) & 15));
}

export function nationalIdOf(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const digits = asciiDigits(value.trim());
  if (!/^[0-9]{10}$/.test(digits) || /^(.)\1+$/.test(digits)) return null;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(digits[i]) * (10 - i);
  const remainder = sum % 11;
  return Number(digits[9]) === (remainder < 2 ? remainder : 11 - remainder) ? digits : null;
}

export function mobileOf(value: unknown) {
  if (typeof value !== "string") return null;
  const number = asciiDigits(value.trim())
    .replace(/[ ()-]/g, "")
    .replace(/^(?:\+98|0098|98|0)?(?=9\d{9}$)/, "0");
  return /^09\d{9}$/.test(number) ? number : null;
}

/** Only spreadsheets may have discarded leading zeros. Always validate after recovery. */
export function importedNationalId(value: unknown) {
  if (typeof value !== "string") return null;
  const digits = asciiDigits(value.trim());
  return /^[0-9]{1,10}$/.test(digits) ? nationalIdOf(digits.padStart(10, "0")) : null;
}
