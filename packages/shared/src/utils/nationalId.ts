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
