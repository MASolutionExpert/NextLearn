import { render, screen } from "@testing-library/react";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import en from "~/locales/en/translation.json";

import CourseUnavailable from "./CourseUnavailable";
import { COURSE_UNAVAILABLE_REASONS } from "./CourseView.constants";

const path = "/course/introduction?language=en#overview";

async function renderUnavailable(
  reason: "requiresAuthentication" | "notFound",
  canAccessCourseList = false,
) {
  const i18n = createInstance();
  await i18n.init({ lng: "en", resources: { en: { translation: en } } });
  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter
        initialEntries={[path]}
      >
        <CourseUnavailable reason={reason} canAccessCourseList={canAccessCourseList} />
      </MemoryRouter>
    </I18nextProvider>,
  );
}

describe("CourseUnavailable", () => {
  it("invites anonymous users to sign in with their exact course destination", async () => {
    const { container } = await renderUnavailable(
      COURSE_UNAVAILABLE_REASONS.REQUIRES_AUTHENTICATION,
    );
    expect(
      screen.getByRole("heading", { name: "Sign in to access the course" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Go to login" })).toHaveAttribute(
      "href",
      `/auth/login?returnTo=${encodeURIComponent(path)}`,
    );
    expect(container.querySelector(".lucide-log-in")).toBeInTheDocument();
  });

  it.each([true, false])(
    "keeps not-found navigation unchanged (course list: %s)",
    async (canAccessCourseList) => {
      await renderUnavailable(COURSE_UNAVAILABLE_REASONS.NOT_FOUND, canAccessCourseList);
      expect(screen.getByRole("heading", { name: "Course not found" })).toBeVisible();
      expect(screen.getByRole("link")).toHaveAttribute(
        "href",
        canAccessCourseList ? "/courses" : "/dashboard",
      );
    },
  );
});
