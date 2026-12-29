import { Link } from "@remix-run/react";
import { PERMISSIONS } from "@repo/shared";
import { useTranslation } from "react-i18next";
import { matchesRequirement } from "~/common/permissions/permission.utils";
import { usePanelMenu } from "./usePanelMenu";
import type { LeafMenuItem } from "~/config/navigationConfig";
const keywords: Record<string, string> = {
  "/courses":
    "دوره کلاس ثبت نام درس سرفصل محتوای دوره دانشجویان استاد آموزش course enrollment edit content",
  "/admin/users": "کاربر دانشجو استاد اپراتور رمز عبور کد ملی ثبت نام import users",
  "/admin/groups": "گروه عضویت گروهی group",
  "/meetings": "جلسه وبینار حضور غیاب میزبان لینک مهمان کلاس آنلاین کنفرانس meeting webinar",
  "/admin/quizzes": "امتحان آزمون سوال نمره نتیجه نتایج quiz exam",
  "/quiz-grading": "تصحیح پاسخ تشریحی نمره grading",
  "/reports": "آمار گزارش عملکرد نتایج reports",
  "/admin/automations": "اتوماسیون خودکار قالب ایمیل automation",
  "/settings": "تنظیمات حساب زبان رمز settings",
};
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[آأإ]/g, "ا")
    .replace(/[\s\u200c\u064b-\u065f]/g, "");
export function QuickLinks({ query, close }: { query: string; close: () => void }) {
  const { menuItems, permissions, user } = usePanelMenu();
  const { t } = useTranslation();
  if (!user) return null;
  const links = menuItems
    .filter((g) => matchesRequirement(permissions, g.restrictedAccessRequirement))
    .flatMap((g) =>
      (g.items as unknown as LeafMenuItem[]).filter(
        (i) => !i.disabled && matchesRequirement(permissions, i.accessRequirement),
      ),
    )
    .map(({ link, label }) => ({ link, label, terms: keywords[link] || "" }));
  const add = (link: string, label: string, terms: string) => links.push({ link, label, terms });
  add("/settings", t("navigationSideBar.settings"), keywords["/settings"]);
  if (permissions.includes(PERMISSIONS.COURSE_CREATE))
    add(
      "/admin/beta-courses/new",
      t("adminCourseView.settings.breadcrumbs.createNew"),
      "دوره جدید ساخت ایجاد افزودن new course",
    );
  if (permissions.includes(PERMISSIONS.ENV_MANAGE)) {
    const env = "/settings?tab=environments";
    add(env, t("settings.tabs.environments"), "تنظیمات سرویس متغیر environment");
    add(
      env + "#liveTraining",
      t("conference.title"),
      "تنظیمات کلاس آنلاین موتور کنفرانس اتصال adobe connect bbb bigbluebutton livekit plugnmeet",
    );
    add(env + "#sms", t("sms.title"), "کاوه نگار kavenegar پیامک sms");
    add(env + "#mail", t("mailSettings.title"), "ایمیل mail smtp");
  }
  if (permissions.includes(PERMISSIONS.SETTINGS_MANAGE))
    add(
      "/settings?tab=features",
      t("settings.tabs.features"),
      "تنظیمات امکانات قابلیت فعال سازی features",
    );
  const words = query.trim().split(/\s+/).map(norm);
  const matches = links.filter((x) => words.every((w) => norm(x.label + x.terms).includes(w)));
  if (!matches.length) return null;
  return (
    <section data-testid="menu-results" className="min-w-0 border-b px-3 py-2">
      <h3 className="mb-1 text-xs font-semibold text-neutral-600">
        {t("navigationSideBar.findInApplication")}
      </h3>
      <div className="flex max-h-[20dvh] flex-wrap gap-1.5 overflow-y-auto">
        {matches.map((x) => (
          <Link
            className="inline-flex min-h-9 max-w-full items-center rounded-lg border bg-primary-50 px-3 text-sm text-primary-800 hover:underline focus-visible:ring-2"
            key={x.link}
            to={x.link}
            onClick={close}
          >
            {x.label}
          </Link>
        ))}
      </div>
    </section>
  );
}
