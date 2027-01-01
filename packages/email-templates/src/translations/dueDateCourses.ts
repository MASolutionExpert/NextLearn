import { COURSE_DUE_DATE_AT_RISK_DAYS, type SupportedLanguages } from "@repo/shared";
import { EmailContent } from "types";

export type DueDateCourse = {
  courseTitle: string;
  learnersCount: number;
};

const DUE_DATE_COURSES_NAMING = {
  NAMED_COURSES: 2,
  MIN_SUMMARIZED_COURSES: 2,
} as const;

type DueDateCoursesCopy = {
  overdue: (courses: string) => EmailContent;
  atRisk: (courses: string, dueWithinDays: number) => EmailContent;
  remainingCourses: (remainingCount: number) => string;
};

const DUE_DATE_COURSES_COPY: Record<SupportedLanguages, DueDateCoursesCopy> = {
  fa: {
    overdue: (courses) => ({
      heading: "دوره‌های مهلت‌گذشته",
      paragraphs: [
        `برخی دانشجویان ${courses} را در مهلت مقرر تکمیل نکرده‌اند.`,
        "برای مشاهدهٔ فهرست افراد، گزارش را باز کنید.",
      ],
      buttonText: "مشاهدهٔ گزارش",
    }),
    atRisk: (courses, dueWithinDays) => ({
      heading: "مهلت دوره‌ها رو به پایان است",
      paragraphs: [
        `برخی دانشجویان هنوز ${courses} را تکمیل نکرده‌اند و ${dueWithinDays} روز فرصت دارند.`,
        "برای مشاهدهٔ فهرست افراد، گزارش را باز کنید.",
      ],
      buttonText: "مشاهدهٔ گزارش",
    }),
    remainingCourses: (remainingCount) => `${remainingCount} بیشتر بیشتر`,
  },
  en: {
    overdue: (courses) => ({
      heading: "Courses past their due date",
      paragraphs: [
        `Some learners did not finish ${courses} by the due date.`,
        "Open the report to see who still needs to finish.",
      ],
      buttonText: "VIEW REPORT",
    }),
    atRisk: (courses, dueWithinDays) => ({
      heading: "Course due dates are approaching",
      paragraphs: [
        `Some learners have not finished ${courses} yet, and the due date is in ${dueWithinDays} days.`,
        "Open the report to see who still needs to finish.",
      ],
      buttonText: "VIEW REPORT",
    }),
    remainingCourses: (remainingCount) => `${remainingCount} more`,
  },
};

/** Names the courses with the most unfinished learners, counting the rest once at least two would be left over. */
export const summarizeDueDateCourseTitles = (
  courses: DueDateCourse[],
  language: SupportedLanguages,
) => {
  const listFormat = new Intl.ListFormat(language, { type: "conjunction" });
  const courseTitles = [...courses]
    .sort(
      (firstCourse, secondCourse) =>
        secondCourse.learnersCount - firstCourse.learnersCount ||
        firstCourse.courseTitle.localeCompare(secondCourse.courseTitle, language),
    )
    .map(({ courseTitle }) => courseTitle);
  const remainingCount = courseTitles.length - DUE_DATE_COURSES_NAMING.NAMED_COURSES;

  if (remainingCount < DUE_DATE_COURSES_NAMING.MIN_SUMMARIZED_COURSES)
    return listFormat.format(courseTitles);

  return listFormat.format([
    ...courseTitles.slice(0, DUE_DATE_COURSES_NAMING.NAMED_COURSES),
    DUE_DATE_COURSES_COPY[language].remainingCourses(remainingCount),
  ]);
};

export const getOverdueCoursesEmailTranslations = (language: SupportedLanguages, courses: string) =>
  DUE_DATE_COURSES_COPY[language].overdue(courses);

export const getCourseDueDatesAtRiskEmailTranslations = (
  language: SupportedLanguages,
  courses: string,
) => DUE_DATE_COURSES_COPY[language].atRisk(courses, COURSE_DUE_DATE_AT_RISK_DAYS);
