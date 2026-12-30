import { PERMISSIONS } from "@repo/shared";
export const COURSES_VIEW_PARAM = "view";

export const COURSES_VIEWS = {
  CATALOGUE: "catalogue",
  TABLE: "table",
} as const;

export type CoursesView = (typeof COURSES_VIEWS)[keyof typeof COURSES_VIEWS];

export const COURSES_CATALOGUE_PATH = "/courses";

export const COURSES_TABLE_PATH = `${COURSES_CATALOGUE_PATH}?${new URLSearchParams({
  [COURSES_VIEW_PARAM]: COURSES_VIEWS.TABLE,
})}`;

export const getRequestedCoursesView = (
  searchParams: URLSearchParams,
  permissions: readonly string[] = [],
): CoursesView => {
  const requested = searchParams.get(COURSES_VIEW_PARAM);
  if (requested === COURSES_VIEWS.TABLE) return COURSES_VIEWS.TABLE;
  if (
    !requested &&
    (permissions.includes(PERMISSIONS.COURSE_READ_ASSIGNED) ||
      permissions.includes(PERMISSIONS.COURSE_UPDATE) ||
      permissions.includes(PERMISSIONS.COURSE_UPDATE_OWN))
  )
    return COURSES_VIEWS.TABLE;
  return COURSES_VIEWS.CATALOGUE;
};
