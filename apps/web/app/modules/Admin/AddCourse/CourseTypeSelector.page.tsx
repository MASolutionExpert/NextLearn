import { useReturnTo } from "~/components/Navigation/returns";
import { Link, useSearchParams } from "@remix-run/react";
import { FileText, FolderUp, Package } from "lucide-react";
import { useTranslation } from "react-i18next";

import SplashScreenImage from "~/assets/svgs/splash-screen-image.svg";
import { setPageTitle } from "~/utils/setPageTitle";

import { COURSE_TYPE_SELECTOR_HANDLES } from "../../../../e2e/data/courses/handles";

import Breadcrumb from "./components/Breadcrumb";
import { CourseTypeCard } from "./components/CourseTypeCard";
import { getAddCourseExitPath, withAddCourseContext } from "./utils/addCourseOrigin";

import type { MetaFunction } from "@remix-run/react";
import type { LucideIcon } from "lucide-react";

type CourseTypeOption = {
  id: "standard" | "scorm" | "nextlearnPackage";
  href: string;
  icon: LucideIcon;
  testId: string;
};

const COURSE_TYPE_OPTIONS: CourseTypeOption[] = [
  {
    id: "standard",
    href: "/admin/beta-courses/new/standard",
    icon: FileText,
    testId: COURSE_TYPE_SELECTOR_HANDLES.STANDARD_CARD,
  },
  {
    id: "scorm",
    href: "/admin/courses/new-scorm",
    icon: Package,
    testId: COURSE_TYPE_SELECTOR_HANDLES.SCORM_CARD,
  },
  {
    id: "nextlearnPackage",
    href: "/admin/courses/import-package",
    icon: FolderUp,
    testId: COURSE_TYPE_SELECTOR_HANDLES.NEXTLEARN_PACKAGE_CARD,
  },
];

export const meta: MetaFunction = ({ matches }) => setPageTitle(matches, "pages.createNewCourse");

const CourseTypeSelectorPage = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const exitPath = useReturnTo(getAddCourseExitPath(searchParams));

  return (
    <main
      data-testid={COURSE_TYPE_SELECTOR_HANDLES.PAGE}
      className="flex h-dvh min-w-0 justify-center overflow-y-auto bg-white px-4 py-5 sm:px-8 lg:px-16 lg:py-8"
    >
      <div className="hidden min-w-0 flex-1 items-center justify-center lg:flex">
        <img src={SplashScreenImage} alt="" className="rounded" />
      </div>
      <div className="my-auto flex w-full min-w-0 max-w-[720px] flex-col gap-5 lg:w-3/5 lg:px-6">
        <Breadcrumb backTo={exitPath} backButtonTestId={COURSE_TYPE_SELECTOR_HANDLES.BACK_BUTTON} />
        <hgroup className="flex flex-col gap-1">
          <h1 className="h3 text-neutral-950">{t("adminCourseTypeSelector.title")}</h1>
          <p className="body-lg-md text-neutral-800">{t("adminCourseTypeSelector.subtitle")}</p>
        </hgroup>
        <ul className="flex flex-col gap-3">
          {COURSE_TYPE_OPTIONS.map((option) => (
            <li key={option.id}>
              <CourseTypeCard
                title={t(`adminCourseTypeSelector.${option.id}.title`)}
                description={t(`adminCourseTypeSelector.${option.id}.description`)}
                href={
                  option.id === "standard"
                    ? withAddCourseContext(option.href, searchParams)
                    : option.href
                }
                icon={option.icon}
                accent={option.id}
                testId={option.testId}
              />
            </li>
          ))}
        </ul>
        <Link
          className="self-start rounded-lg border px-5 py-3 text-sm font-medium hover:bg-neutral-50"
          to={exitPath}
        >
          {t("common.button.cancel")}
        </Link>
      </div>
    </main>
  );
};

export default CourseTypeSelectorPage;
