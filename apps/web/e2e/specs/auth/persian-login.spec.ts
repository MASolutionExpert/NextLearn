import { expect, test } from "@playwright/test";

import { LOGIN_PAGE_HANDLES } from "../../data/auth/handles";

for (const width of [390, 1600]) {
  test("Persian login and English restoration at " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/auth/login");
    const language = page.locator('select:has(option[value="fa"])');
    for (const code of ["fa", "en"]) {
      await language.selectOption(code);
      await expect(page.locator("html")).toHaveAttribute("lang", code);
      await page.reload();
      await expect(language).toHaveValue(code);
      await expect(page.locator("html")).toHaveAttribute("dir", code === "fa" ? "rtl" : "ltr");
      for (const field of [LOGIN_PAGE_HANDLES.EMAIL, LOGIN_PAGE_HANDLES.PASSWORD]) {
        await expect(page.getByTestId(field)).toHaveCSS("direction", "ltr");
      }
      await expect(page.getByTestId(LOGIN_PAGE_HANDLES.LOGIN)).toHaveText(
        code === "fa" ? "ورود" : "Login",
      );
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  });
}
