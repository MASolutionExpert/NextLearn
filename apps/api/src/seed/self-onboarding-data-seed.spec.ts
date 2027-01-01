import { SELF_ONBOARDING_DEMO_COVER_KEY, SUPPORTED_LANGUAGES } from "@repo/shared";

import { selfOnboardingCourses } from "./self-onboarding-data-seed";

describe("localized self-onboarding examples", () => {
  it("provides matching complete EN and FA courses rather than translating only the video overlay", () => {
    const english = selfOnboardingCourses.filter(
      (course) => course.language === SUPPORTED_LANGUAGES.EN,
    );
    const persian = selfOnboardingCourses.filter(
      (course) => course.language === SUPPORTED_LANGUAGES.FA,
    );
    expect(english).toHaveLength(3);
    expect(persian).toHaveLength(3);
    expect(persian.map((course) => course.title)).toEqual([
      "اصول پشتیبانی مشتری",
      "مدیریت گفت‌وگوهای دشوار",
      "رهبری تیم",
    ]);
    expect(
      persian.every((course) =>
        course.chapters.every((chapter) =>
          chapter.lessons.every(
            (lesson) => lesson.description && !lesson.description.includes("Practical skills"),
          ),
        ),
      ),
    ).toBe(true);
    for (const course of selfOnboardingCourses) {
      expect(course.thumbnailS3Key).toBe(SELF_ONBOARDING_DEMO_COVER_KEY);
      expect(course.chapters[0].lessons).toHaveLength(2);
      expect(`${course.title} ${course.description}`).not.toMatch(/fake|test|e2e|worker/i);
    }
  });
});
