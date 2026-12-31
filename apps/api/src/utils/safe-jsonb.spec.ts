import { Type } from "@sinclair/typebox";
import { pgTable } from "drizzle-orm/pg-core";

import { safeJsonb } from "./safe-jsonb";

describe("safeJsonb driver contract", () => {
  const definition = safeJsonb(
    "settings",
    Type.Object({
      enabled: Type.Boolean({ default: true }),
      title: Type.String({ default: "" }),
    }),
  );
  const { settings } = pgTable("course_test", { settings: definition.column });

  it("encodes validated values once and preserves the caller's object", () => {
    const input = { enabled: false, title: "دوره", ignored: true };
    const encoded = settings.mapToDriverValue(input);
    expect(typeof encoded).toBe("string");
    expect(settings.mapFromDriverValue(encoded)).toEqual({ enabled: false, title: "دوره" });
    expect(input.ignored).toBe(true);
  });

  it("encodes the fallback as JSON and accepts parsed values", () => {
    const encoded = settings.mapToDriverValue(JSON.parse('{"enabled":"invalid"}'));
    expect(typeof encoded).toBe("string");
    expect(settings.mapFromDriverValue(encoded)).toEqual({ enabled: true, title: "" });
    expect(settings.mapFromDriverValue({ enabled: false, title: "A" })).toEqual({
      enabled: false,
      title: "A",
    });
  });
});
