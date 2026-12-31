import { pgTable } from "drizzle-orm/pg-core";

import { nativeJsonb } from "./custom-types";

describe("nativeJsonb", () => {
  const { payload } = pgTable("events", { payload: nativeJsonb<object>("payload") });

  it.each([
    { value: {} },
    { value: { text: "آموزش", flags: [true, null] } },
    { value: ["email", "sms"] },
  ])("encodes exactly once for the Drizzle postgres-js driver", ({ value }) => {
    const encoded = payload.mapToDriverValue(value);
    expect(encoded).toBe(JSON.stringify(value));
    expect(payload.mapFromDriverValue(encoded)).toEqual(value);
    expect(payload.mapFromDriverValue(value)).toEqual(value);
  });
});
