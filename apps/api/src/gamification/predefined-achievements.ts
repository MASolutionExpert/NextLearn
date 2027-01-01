import {
  ACHIEVEMENT_ICONS,
  ACHIEVEMENT_REQUIREMENT_TYPES,
  ACHIEVEMENT_VISIBILITY,
  GAMIFICATION_EVENT_TYPES,
} from "@repo/shared";

import type { PredefinedAchievement } from "./gamification.types";

/**
 * Seeded per tenant by key: a new entry is seeded and backfilled on the next startup,
 * but edits to an existing entry do not reach tenants that already have it.
 */
export const PREDEFINED_ACHIEVEMENTS: PredefinedAchievement[] = [
  {
    key: "first_login",
    title: {
      fa: "خوش‌آمدید",
      en: "Welcome aboard",
    },
    description: {
      fa: "برای نخستین بار وارد سامانه شوید.",
      en: "Log in for the first time.",
    },
    eventType: GAMIFICATION_EVENT_TYPES.LOGIN,
    requirementType: ACHIEVEMENT_REQUIREMENT_TYPES.FIRST_TIME,
    filters: {},
    visibility: ACHIEVEMENT_VISIBILITY.VISIBLE,
    icon: ACHIEVEMENT_ICONS.DOOR_OPEN,
    levels: [{ level: 1, threshold: 1, xpReward: 10 }],
  },
  {
    key: "login_streak",
    title: {
      fa: "پشتکار",
      en: "On a roll",
    },
    description: {
      fa: "چند روز پیاپی وارد سامانه شوید.",
      en: "Log in on consecutive days.",
    },
    eventType: GAMIFICATION_EVENT_TYPES.LOGIN,
    requirementType: ACHIEVEMENT_REQUIREMENT_TYPES.STREAK,
    filters: {},
    visibility: ACHIEVEMENT_VISIBILITY.VISIBLE,
    icon: ACHIEVEMENT_ICONS.FLAME,
    levels: [
      { level: 1, threshold: 3, xpReward: 30 },
      { level: 2, threshold: 7, xpReward: 70 },
      { level: 3, threshold: 14, xpReward: 150 },
    ],
  },
  {
    key: "first_lesson",
    title: {
      fa: "نخستین گام",
      en: "First steps",
    },
    description: {
      fa: "اولین محتوای آموزشی را به پایان برسانید.",
      en: "Complete your first lesson.",
    },
    eventType: GAMIFICATION_EVENT_TYPES.LESSON_COMPLETED,
    requirementType: ACHIEVEMENT_REQUIREMENT_TYPES.FIRST_TIME,
    filters: {},
    visibility: ACHIEVEMENT_VISIBILITY.VISIBLE,
    icon: ACHIEVEMENT_ICONS.BOOK_OPEN,
    levels: [{ level: 1, threshold: 1, xpReward: 20 }],
  },
  {
    key: "lessons_completed",
    title: {
      fa: "یادگیری پیوسته",
      en: "Lesson collector",
    },
    description: {
      fa: "محتواهای آموزشی را به پایان برسانید.",
      en: "Complete lessons.",
    },
    eventType: GAMIFICATION_EVENT_TYPES.LESSON_COMPLETED,
    requirementType: ACHIEVEMENT_REQUIREMENT_TYPES.COUNT,
    filters: {},
    visibility: ACHIEVEMENT_VISIBILITY.VISIBLE,
    icon: ACHIEVEMENT_ICONS.STAR,
    levels: [
      { level: 1, threshold: 5, xpReward: 50 },
      { level: 2, threshold: 25, xpReward: 100 },
      { level: 3, threshold: 50, xpReward: 200 },
    ],
  },
  {
    key: "first_course",
    title: {
      fa: "اولین دوره",
      en: "Course finisher",
    },
    description: {
      fa: "نخستین دورهٔ آموزشی خود را به پایان برسانید.",
      en: "Complete your first course.",
    },
    eventType: GAMIFICATION_EVENT_TYPES.COURSE_COMPLETED,
    requirementType: ACHIEVEMENT_REQUIREMENT_TYPES.FIRST_TIME,
    filters: {},
    visibility: ACHIEVEMENT_VISIBILITY.VISIBLE,
    icon: ACHIEVEMENT_ICONS.GRADUATION_CAP,
    levels: [{ level: 1, threshold: 1, xpReward: 100 }],
  },
  {
    key: "courses_completed",
    title: {
      fa: "دانش‌پژوه",
      en: "Knowledge seeker",
    },
    description: {
      fa: "دوره‌های آموزشی را به پایان برسانید.",
      en: "Complete courses.",
    },
    eventType: GAMIFICATION_EVENT_TYPES.COURSE_COMPLETED,
    requirementType: ACHIEVEMENT_REQUIREMENT_TYPES.COUNT,
    filters: {},
    visibility: ACHIEVEMENT_VISIBILITY.VISIBLE,
    icon: ACHIEVEMENT_ICONS.TROPHY,
    levels: [
      { level: 1, threshold: 3, xpReward: 150 },
      { level: 2, threshold: 10, xpReward: 400 },
    ],
  },
  {
    key: "perfect_quiz",
    title: {
      fa: "نمرهٔ کامل",
      en: "Flawless",
    },
    description: {
      fa: "در یک آزمون نمرهٔ کامل بگیرید.",
      en: "Pass a quiz with a score of 100%.",
    },
    eventType: GAMIFICATION_EVENT_TYPES.QUIZ_COMPLETED,
    requirementType: ACHIEVEMENT_REQUIREMENT_TYPES.FIRST_TIME,
    filters: { minScore: 100 },
    visibility: ACHIEVEMENT_VISIBILITY.VISIBLE,
    icon: ACHIEVEMENT_ICONS.TARGET,
    levels: [{ level: 1, threshold: 1, xpReward: 50 }],
  },
];
