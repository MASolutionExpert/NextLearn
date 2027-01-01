import * as Direction from "@radix-ui/react-direction";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Input } from "~/components/ui/input";
import { Select, SelectTrigger } from "~/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "~/components/ui/tabs";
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
  it("rejects duplicated Persian words in interface labels", () => {
    const repeated = /(?<![آ-ی‌])([آ-ی‌]{2,})(?: +\1)+(?![آ-ی‌])/gu;
    expect(JSON.stringify(fa).match(repeated) ?? []).toEqual([]);
  });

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
it.each(["rtl", "ltr"] as const)("propagates %s to tab and select primitives", (dir) => {
  const { container } = render(
    <Direction.Provider dir={dir}>
      <Tabs defaultValue="one">
        <TabsList>
          <TabsTrigger value="one">One</TabsTrigger>
        </TabsList>
      </Tabs>
      <Select>
        <SelectTrigger>Choose</SelectTrigger>
      </Select>
    </Direction.Provider>,
  );
  expect(container.firstElementChild?.getAttribute("dir")).toBe(dir);
  expect(container.querySelector('[role="combobox"]')?.getAttribute("dir")).toBe(dir);
});
