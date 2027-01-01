import { SELF_ONBOARDING_DEMO_COVER_KEY, SUPPORTED_LANGUAGES } from "@repo/shared";

import { LESSON_TYPES } from "src/lesson/lesson.type";

import type { NiceCourseData } from "src/utils/types/test-types";

const topics = [
  { en: "Customer support fundamentals", fa: "اصول پشتیبانی مشتری" },
  { en: "Handling difficult conversations", fa: "مدیریت گفت‌وگوهای دشوار" },
  { en: "Team leadership", fa: "رهبری تیم" },
];

/** Complete, local media-backed examples; no fake test courses, random thumbnails or untranslated lesson text. */
export const selfOnboardingCourses: NiceCourseData[] = topics.flatMap((topic) =>
  [SUPPORTED_LANGUAGES.EN, SUPPORTED_LANGUAGES.FA].map((language) => {
    const persian = language === SUPPORTED_LANGUAGES.FA;
    return {
      title: topic[language],
      description: persian
        ? "مهارت‌های کاربردی برای کار روزانه تیم."
        : "Practical skills for everyday teamwork.",
      category: persian ? "توسعه حرفه‌ای" : "Professional development",
      language,
      thumbnailS3Key: SELF_ONBOARDING_DEMO_COVER_KEY,
      status: "published" as const,
      hasCertificate: true,
      priceInCents: 0,
      chapters: [
        {
          title: persian ? "از دانش تا عمل" : "From knowledge to practice",
          isFreemium: false,
          lessons: [
            {
              type: LESSON_TYPES.CONTENT,
              title: persian ? "آمادگی برای گفت‌وگو" : "Preparing for the conversation",
              description: persian
                ? "هدف گفت‌وگو را مشخص کنید، نیاز طرف مقابل را بشناسید و روی گام بعدی توافق کنید."
                : "Set the goal, understand the other person's needs and agree on a concrete next step.",
            },
            {
              type: LESSON_TYPES.CONTENT,
              title: persian ? "کاربرد مهارت‌ها در محیط کار" : "Apply your skills at work",
              description: persian
                ? "با مثالی از تیم خود تمرین کنید. نتیجه را بسنجید و برای ادامه برنامه بریزید."
                : "Practice the steps using an example from your team. Check the outcome and plan what to do next.",
            },
          ],
        },
      ],
    };
  }),
);
