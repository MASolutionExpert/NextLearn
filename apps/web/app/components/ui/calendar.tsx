import * as Direction from "@radix-ui/react-direction";
import { format } from "date-fns";
import { faIR } from "date-fns/locale";
import { createContext, useContext } from "react";
import { Day, DayButton, DayPicker } from "react-day-picker";

import { Checkmark } from "~/assets/svgs";
import { buttonVariants } from "~/components/ui/button";
import { cn } from "~/lib/utils";

import { PersianMonth } from "./PersianMonth";

import type { DayButtonProps, DayPickerProps, DayProps } from "react-day-picker";

export type CalendarProps = DayPickerProps & {
  dates?: string[];
  variant?: "default" | "streak";
  getDayTestId?: (date: Date) => string;
};

const CalendarContext = createContext<Pick<CalendarProps, "dates" | "getDayTestId">>({});

function CalendarButton(props: DayButtonProps) {
  const { getDayTestId } = useContext(CalendarContext);
  return <DayButton {...props} data-testid={getDayTestId?.(props.day.date)} />;
}

function StreakDay(props: DayProps) {
  const { dates } = useContext(CalendarContext);
  const completed =
    !props.modifiers.hidden && dates?.includes(format(props.day.date, "yyyy-MM-dd"));
  return (
    <Day
      {...props}
      className={cn(
        props.className,
        props.modifiers.outside && "bg-neutral-100",
        completed && "border-success-500 bg-success-500",
        completed && props.modifiers.outside && "border-success-200 bg-success-200",
      )}
    >
      {completed ? (
        <Checkmark
          className="size-6 text-white"
          aria-label={format(props.day.date, "yyyy-MM-dd")}
        />
      ) : (
        props.children
      )}
    </Day>
  );
}

const navigation = cn(
  buttonVariants({ variant: "ghost", size: "icon" }),
  "absolute top-1 z-10 size-8 rounded-full text-mds-text-secondary hover:bg-mds-bg-subtle hover:text-mds-text [&>svg]:size-4 [&>svg]:fill-current",
);

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  dates,
  variant = "streak",
  getDayTestId,
  ...props
}: CalendarProps) {
  const direction = Direction.useDirection(
    props.dir === "rtl" || props.dir === "ltr" ? props.dir : undefined,
  );
  if (props.mode === "single" && (direction === "rtl" || props.locale?.code === "fa-IR"))
    return (
      <PersianMonth
        {...props}
        className={className}
        getDayTestId={getDayTestId}
        showOutsideDays={showOutsideDays}
      />
    );

  const streak = variant === "streak";
  return (
    <CalendarContext.Provider value={{ dates, getDayTestId }}>
      <DayPicker
        {...(direction === "rtl" ? { dir: direction, locale: faIR, weekStartsOn: 6 as const } : {})}
        showOutsideDays={showOutsideDays}
        navLayout="around"
        className={cn("w-min max-w-[320px] md:w-full", className)}
        classNames={{
          months: "flex flex-col sm:flex-row gap-4",
          month: cn(
            "relative space-y-4",
            streak && "rounded-2xl border border-primary-500 px-2.5 pb-4 lg:px-6",
          ),
          button_previous: cn(navigation, "start-0"),
          button_next: cn(navigation, "end-0"),
          month_caption: cn(
            "flex h-10 items-center justify-center",
            streak && "border-b border-primary-500",
          ),
          caption_label: props.captionLayout === "dropdown" ? "sr-only" : "truncate body-lg-md",
          dropdowns: "flex items-center justify-center gap-mds-8",
          dropdown:
            "h-9 cursor-pointer appearance-none rounded-mds-field border border-mds-border-strong bg-mds-bg-field bg-mds-select-chevron bg-[length:16px] bg-[position:right_10px_center] bg-no-repeat ps-mds-12 pe-mds-32 rtl:bg-[position:left_10px_center] text-sm font-semibold text-mds-text focus:ring-1 focus:ring-mds-focus-ring",
          month_grid: "w-full border-collapse",
          weekdays: "flex pb-mds-8",
          weekday: "flex-1 text-center text-xs font-semibold uppercase text-mds-text-muted",
          week: cn("flex w-full mt-1", streak && "mt-3 gap-1.5 lg:gap-2"),
          day: streak
            ? "flex size-8 shrink-0 items-center justify-center rounded-full border border-neutral-300 p-0 text-sm"
            : "relative flex flex-1 justify-center p-0 text-center text-sm",
          day_button: cn(
            buttonVariants({ variant: "ghost", size: "icon" }),
            "size-9 rounded-full p-0 font-normal text-mds-text hover:bg-mds-bg-subtle",
          ),
          selected:
            "[&>button]:bg-primary-700 [&>button]:text-white [&>button:hover]:bg-primary-600",
          today: "[&:not([aria-selected])>button]:bg-mds-bg-subtle",
          outside: "text-neutral-500 opacity-50",
          disabled: "text-neutral-300 opacity-50",
          hidden: "invisible",
          ...classNames,
        }}
        components={streak ? { Day: StreakDay } : { DayButton: CalendarButton }}
        {...props}
      />
    </CalendarContext.Provider>
  );
}
Calendar.displayName = "Calendar";
export { Calendar };
