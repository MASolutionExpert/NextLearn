// Pass an authenticated Playwright page on the panel origin and optional detail paths.
// This read-only audit returns geometry problems without logging private page content.
export async function auditPanel(page, extraPaths = []) {
  const origin = new URL(page.url()).origin;
  const paths = [
    "/dashboard",
    "/courses",
    "/admin/users",
    "/admin/groups",
    "/admin/categories",
    "/admin/automations",
    "/admin/quizzes",
    "/quiz-grading",
    "/admin/activity-logs",
    "/admin/gamification",
    "/reports",
    "/meetings",
    "/settings",
    ...extraPaths,
  ];
  const results = [];
  for (const route of paths) {
    const url = new URL(route, origin);
    if (url.origin !== origin) throw new Error("Expected panel path");
    const issues = [];
    await page.goto(url.href, { waitUntil: "domcontentloaded" });
    await page.locator("main").last().waitFor();
    if (new URL(page.url()).pathname !== url.pathname) issues.push(["redirect"]);
    await page.waitForTimeout(850);

    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 850 });
      await page.waitForTimeout(210);
      const flags = await page.evaluate(() => {
        const out = [];
        const main = document.querySelector("main");
        if (!main) return ["no-main"];
        if (
          main.scrollWidth > main.clientWidth + 3 ||
          document.documentElement.scrollWidth > innerWidth + 3
        )
          out.push("overflow");
        const back = [
          ...document.querySelectorAll("[data-testid=nav-parent],main a,main button"),
        ].filter(
          (el) =>
            el.offsetWidth &&
            (el.dataset.testid === "nav-parent" ||
              el.querySelector("svg.lucide-arrow-left") ||
              /^بازگشت$/.test(el.textContent.trim())),
        );
        if (back.length > 1) out.push("backs=" + back.length);
        const bad = [...main.querySelectorAll("tbody td")].filter(
          (td) =>
            td.clientWidth &&
            td.scrollWidth > td.clientWidth + 4 &&
            getComputedStyle(td).overflowX === "visible",
        );
        if (bad.length) out.push("cells=" + bad.length + ":" + bad[0].cellIndex);
        const tabs = [...main.querySelectorAll("[role=tablist]")].filter(
          (el) =>
            el.clientWidth &&
            el.scrollWidth > el.clientWidth + 2 &&
            getComputedStyle(el).overflowX === "hidden",
        );
        if (tabs.length) out.push("tabs=" + tabs.length);
        return out;
      });
      if (flags.length) issues.push([width, ...flags]);
    }

    results.push({ route, issues });
  }
  return results;
}
