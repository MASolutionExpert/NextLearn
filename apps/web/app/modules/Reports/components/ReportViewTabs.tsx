import { useEffect, useRef, useState } from "react";
import { ChevronRight, ChevronLeft } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Tabs, TabsList, TabsTrigger } from "~/components/ui/tabs";

import { REPORTS_HANDLES } from "../../../../e2e/data/reports/handles";
import { REPORT_VIEW_TABS } from "../constants/reports.constants";

import type { ReportView } from "../types/reports.types";

type ReportViewTabsProps = {
  view: ReportView;
  onViewChange: (view: ReportView) => void;
};

export function ReportViewTabs({ view, onViewChange }: ReportViewTabsProps) {
  const { t, i18n } = useTranslation();
  const strip = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });
  const rtl = i18n.dir() === "rtl";
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const measure = () => {
      const max = el.scrollWidth - el.clientWidth;
      const pos = Math.abs(el.scrollLeft);
      setEdges({ start: pos > 1, end: max - pos > 1 });
    };
    const selected = el.querySelector<HTMLElement>('[aria-selected="true"]');
    if (selected) {
      const a = el.getBoundingClientRect(),
        b = selected.getBoundingClientRect();
      if (b.left < a.left || b.right > a.right)
        el.scrollLeft += b.left - a.left + (b.width - a.width) / 2;
    }
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(el);
    if (el.firstElementChild) observer?.observe(el.firstElementChild);
    return () => {
      observer?.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, [view, rtl, i18n.language]);
  function arrow(end: boolean) {
    const Icon = end !== rtl ? ChevronRight : ChevronLeft;
    return (
      <button
        type="button"
        data-testid={end ? "report-next" : "report-previous"}
        className="grid size-10 shrink-0 place-items-center rounded-lg border bg-white text-primary-800 disabled:opacity-40"
        aria-label={t(end ? "settings.scrollNext" : "settings.scrollPrevious")}
        disabled={end ? !edges.end : !edges.start}
        onClick={() => {
          const el = strip.current;
          if (el)
            el.scrollBy({
              left: (end !== rtl ? 1 : -1) * Math.max(100, el.clientWidth * 0.75),
              behavior: "smooth",
            });
        }}
      >
        <Icon className="size-5" aria-hidden />
      </button>
    );
  }
  const overflow = edges.start || edges.end;

  return (
    <Tabs
      dir={rtl ? "rtl" : "ltr"}
      className="flex min-w-0 w-full items-center gap-1 border-b"
      value={view}
      onValueChange={(nextView) => onViewChange(nextView as ReportView)}
    >
      {overflow && arrow(false)}
      <div ref={strip} className="min-w-0 flex-1 overflow-x-auto overscroll-x-contain">
        <TabsList
          aria-label={t("reports.views.title")}
          className="h-auto min-w-max justify-start gap-2 rounded-none bg-transparent p-0"
        >
          {REPORT_VIEW_TABS.map(({ view: tabView, icon: ViewIcon }) => (
            <TabsTrigger
              key={tabView}
              value={tabView}
              data-testid={REPORTS_HANDLES.viewTab(tabView)}
              className="gap-2 rounded-none border-b-2 border-transparent px-4 py-3 data-[state=active]:border-primary-600 data-[state=active]:bg-transparent data-[state=active]:text-primary-700 data-[state=active]:shadow-none"
            >
              <ViewIcon className="size-4" aria-hidden="true" />
              {t(`reports.views.${tabView}`)}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {overflow && arrow(true)}
    </Tabs>
  );
}
