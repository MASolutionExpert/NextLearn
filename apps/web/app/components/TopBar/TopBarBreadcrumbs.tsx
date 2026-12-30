import { ArrowLeft, Home } from "lucide-react";
import { Link, useLocation, useNavigate } from "@remix-run/react";
import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "~/components/ui/breadcrumb";
import { restore, useTrail } from "~/components/Navigation/returns";
import { cn } from "~/lib/utils";
import type { TopBarBreadcrumb } from "./TopBar.types";

export const TopBarBreadcrumbs = ({ breadcrumbs }: { breadcrumbs: TopBarBreadcrumb[] }) => {
  const trail = useTrail();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  // Only pop a known, exact destination inside this authenticated layout.
  const follow = (target: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.ctrlKey ||
      e.metaKey ||
      e.shiftKey ||
      e.altKey ||
      target !== trail.parentEntry
    )
      return;
    e.preventDefault();
    navigate(-1);
  };
  const { t } = useTranslation();
  const current = breadcrumbs.at(-1);
  if (!current) return null;
  const parents = breadcrumbs
    .slice(0, -1)
    .filter(
      ({ href }) =>
        href.startsWith("/") &&
        !href.startsWith("//") &&
        (href.split("?")[0] !== pathname || pathname === "/quiz-grading") &&
        href !== "/dashboard",
    );
  const home = t("navigationSideBar.dashboard");
  const editor = /^\/admin\/beta-courses\/[^/]+$/.test(pathname);
  let title = current.title;
  if (editor && (trail.source || trail.course)) {
    parents.push(
      trail.source
        ? { title: t("quizLibrary.title"), href: trail.source }
        : { title: current.title, href: trail.course! },
    );
    if (!trail.source) title = t("modernCourseView.contents.edit");
  }
  if (!parents.length && trail.root && trail.root !== pathname && trail.root !== "/dashboard") {
    const labels: Record<string, string> = {
      "/courses": t("navigationSideBar.courses"),
      "/meetings": t("meetings.title"),
      "/admin/automations": t("automationWorkspace.title"),
      "/forum": t("navigationSideBar.forum"),
      "/admin/ai-conversations": t("navigationSideBar.ai"),
      "/assistant": t("navigationSideBar.aiAssistant"),
    };
    if (labels[trail.root]) parents.push({ href: trail.root, title: labels[trail.root] });
  }
  const showHome = pathname !== "/dashboard" && !!trail.root;
  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap gap-1 text-sm font-semibold text-mds-text-muted sm:gap-2">
        {showHome && (
          <BreadcrumbItem>
            <Link
              to="/dashboard"
              onClick={follow("/dashboard")}
              replace
              title={home}
              aria-label={home}
              data-testid="nav-home"
              className="grid size-10 place-items-center rounded-lg border bg-white text-primary-800 hover:bg-primary-50 focus-visible:ring-2"
            >
              <Home className="size-4" aria-hidden />
            </Link>
          </BreadcrumbItem>
        )}
        {parents.map(({ title: label, href }, i) => {
          const parent = i === parents.length - 1;
          return (
            <Fragment key={href + i}>
              <BreadcrumbItem
                className={cn(
                  "min-w-0 max-w-[12rem] rtl:max-w-[12rem]",
                  !parent && "hidden lg:flex",
                  parent && "max-md:flex-1",
                )}
              >
                <Link
                  to={pathname === "/quiz-grading" ? href : restore(trail, href)}
                  onClick={follow(pathname === "/quiz-grading" ? href : restore(trail, href))}
                  replace
                  title={label}
                  data-testid={parent ? "nav-parent" : "nav-ancestor"}
                  className={cn(
                    "inline-flex min-h-10 min-w-0 max-w-full items-center gap-1.5 rounded-lg text-primary-800 hover:bg-primary-50 focus-visible:ring-2",
                    parent ? "border bg-white px-2.5" : "px-1 hover:underline",
                  )}
                >
                  {parent && <ArrowLeft aria-hidden className="size-4 shrink-0" />}
                  <span className="truncate">{label}</span>
                </Link>
              </BreadcrumbItem>
              <BreadcrumbSeparator
                className={cn("font-normal", parent ? "max-md:hidden" : "max-lg:hidden")}
              >
                /
              </BreadcrumbSeparator>
            </Fragment>
          );
        })}
        <BreadcrumbItem className={cn("min-w-0", parents.length && "max-md:sr-only")}>
          <span aria-current="page" title={title} className="truncate text-primary-700">
            {title}
          </span>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
};
