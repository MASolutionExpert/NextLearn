import { randomInt } from "node:crypto";

export function testIdentity(): { nationalId: string; phone: string } {
  const digits = String(randomInt(100000000, 1000000000));
  const remainder =
    Array.from(digits).reduce((sum, digit, index) => sum + Number(digit) * (10 - index), 0) % 11;
  const nationalId = digits + String(remainder < 2 ? remainder : 11 - remainder);
  if (new Set(nationalId).size === 1) return testIdentity();
  return { nationalId, phone: "09" + digits };
}
