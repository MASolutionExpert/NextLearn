import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Input } from "~/components/ui/input";
import { getDateLocale } from "~/utils/getDateLocale";

import en from "./en/translation.json";
import fa from "./fa/translation.json";

function tokens(value: unknown): unknown {
  if (typeof value === "string") {
    return {
      populated: !!value.trim(),
      tokens: value.match(/\{\{[^{}]+\}\}|<\/?[a-zA-Z0-9][^<>]*>/g)?.sort() ?? [],
    };
  }
  if (Array.isArray(value)) return value.map(tokens);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, tokens(v)]));
}

describe("Persian interface", () => {
  it("preserves translation keys, markup and interpolation variables", () => {
    expect(tokens(fa)).toEqual(tokens(en));
    expect(fa.common.languages.fa).toBe("فارسی");
    expect(getDateLocale("fa-IR").code).toBe("fa-IR");
  });

  it("keeps credentials LTR while ordinary fields follow their content", () => {
    const { container } = render(
      <div dir="rtl">
        <Input type="email" />
        <Input type="password" />
        <Input name="username" />
        <Input name="apiKey" />
        <Input name="title" />
        <Input dir="rtl" />
      </div>,
    );
    expect(Array.from(container.querySelectorAll("input"), (el) => el.dir)).toEqual([
      "ltr",
      "ltr",
      "ltr",
      "ltr",
      "auto",
      "rtl",
    ]);
  });
});
