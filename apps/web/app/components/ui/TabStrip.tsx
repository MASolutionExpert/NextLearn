import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

export function TabStrip({
  name,
  active,
  children,
}: {
  name: string;
  active: string;
  children: ReactNode;
}) {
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
      const start = pos > 1,
        end = max - pos > 1;
      setEdges((previous) =>
        previous.start === start && previous.end === end ? previous : { start, end },
      );
    };
    const selected = el.querySelector<HTMLElement>('[aria-selected="true"]');
    if (selected) {
      const bounds = el.getBoundingClientRect(),
        tab = selected.getBoundingClientRect();
      if (tab.left < bounds.left || tab.right > bounds.right)
        el.scrollLeft += tab.left - bounds.left + (tab.width - bounds.width) / 2;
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
  }, [active, rtl, i18n.language]);
  function arrow(end: boolean) {
    const Icon = end !== rtl ? ChevronRight : ChevronLeft;
    return (
      <button
        type="button"
        aria-controls={name + "-strip"}
        data-testid={name + (end ? "-next" : "-previous")}
        className="grid size-10 shrink-0 place-items-center rounded-lg border bg-white text-primary-800 disabled:opacity-40"
        aria-label={t(end ? "settings.scrollNext" : "settings.scrollPrevious")}
        disabled={end ? !edges.end : !edges.start}
        onClick={() => {
          const el = strip.current;
          if (el)
            el.scrollBy({
              left: (end !== rtl ? 1 : -1) * Math.max(100, el.clientWidth * 0.75),
              behavior: "auto",
            });
        }}
      >
        <Icon className="size-5" aria-hidden />
      </button>
    );
  }
  const overflow = edges.start || edges.end;

  return (
    <>
      {" "}
      {overflow && arrow(false)}
      <div
        ref={strip}
        id={name + "-strip"}
        data-testid={name + "-strip"}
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
        {children}{" "}
      </div>
      {overflow && arrow(true)}
    </>
  );
}
