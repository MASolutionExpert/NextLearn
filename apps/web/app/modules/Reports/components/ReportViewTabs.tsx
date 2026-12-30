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
  const drag = useRef<{ id: number; start: number; scroll: number } | null>(null);
  const moved = useRef(false);
  const [edges, setEdges] = useState({ start: false, end: false });
  const rtl = i18n.dir() === "rtl";
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    // A native, non-passive listener can claim horizontal swipes before
    // the browser cancels pointer delivery. Leave vertical scroll and zoom alone.
    let origin: { x: number; y: number; scroll: number } | undefined;
    function startTouch(event: TouchEvent) {
      moved.current = false;
      const finger = event.touches[0];
      origin =
        event.touches.length === 1 && finger
          ? { x: finger.clientX, y: finger.clientY, scroll: strip.current?.scrollLeft ?? 0 }
          : undefined;
    }
    function moveTouch(event: TouchEvent) {
      const finger = event.touches[0];
      const element = strip.current;
      if (!element || !origin || !finger || event.touches.length !== 1) return;
      const dx = finger.clientX - origin.x;
      const dy = finger.clientY - origin.y;
      if (!moved.current) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 5) return;
        if (Math.abs(dy) >= Math.abs(dx)) {
          origin = undefined;
          return;
        }
      }
      if (event.cancelable) event.preventDefault();
      moved.current = true;
      element.scrollLeft = origin.scroll - dx;
    }
    el.addEventListener("touchstart", startTouch, { passive: true });
    el.addEventListener("touchmove", moveTouch, { passive: false });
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
      el.removeEventListener("touchstart", startTouch);
      el.removeEventListener("touchmove", moveTouch);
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
      activationMode="manual"
      dir={rtl ? "rtl" : "ltr"}
      className="flex min-w-0 w-full items-center gap-1 border-b"
      value={view}
      onValueChange={(nextView) => onViewChange(nextView as ReportView)}
    >
      {overflow && arrow(false)}
      <div
        ref={strip}
        data-testid="report-strip"
        dir={rtl ? "rtl" : "ltr"}
        style={{ touchAction: "pan-y pinch-zoom" }}
        className="min-w-0 flex-1 overflow-x-auto overscroll-x-contain select-none [&_button]:cursor-grab [&_button:active]:cursor-grabbing"
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          moved.current = false;

          drag.current = {
            id: event.pointerId,
            start: event.clientX,
            scroll: event.currentTarget.scrollLeft,
          };
        }}
        onPointerMove={(event) => {
          const state = drag.current;
          if (
            !state ||
            event.pointerId !== state.id ||
            (event.pointerType === "mouse" && !(event.buttons & 1))
          )
            return;
          const delta = event.clientX - state.start;
          if (!moved.current && Math.abs(delta) < 5) return;
          moved.current = true;
          if (!event.currentTarget.hasPointerCapture(state.id))
            event.currentTarget.setPointerCapture(state.id);
          event.currentTarget.scrollLeft = state.scroll - delta;
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onClickCapture={(event) => {
          if (moved.current && event.detail) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
      >
        <TabsList
          aria-label={t("reports.views.title")}
          className="h-auto min-w-max justify-start gap-2 rounded-none bg-transparent p-0"
        >
          {REPORT_VIEW_TABS.map(({ view: tabView, icon: ViewIcon }) => (
            <TabsTrigger
              key={tabView}
              value={tabView}
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                if (event.detail > 0) {
                  event.currentTarget.focus({ preventScroll: true });
                  if (view !== tabView) onViewChange(tabView);
                }
              }}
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
