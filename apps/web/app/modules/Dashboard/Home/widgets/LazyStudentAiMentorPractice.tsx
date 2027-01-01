import { lazy, Suspense } from "react";

import type { DashboardWidgetSize } from "../types";

const Practice = lazy(() =>
  import("./student-ai-mentor-practice").then((module) => ({
    default: module.WidgetStudentAiMentorPractice,
  })),
);

export function WidgetStudentAiMentorPractice(props: { widgetSize?: DashboardWidgetSize }) {
  return (
    <Suspense
      fallback={
        <div role="status" aria-busy="true" className="min-h-24 animate-pulse bg-neutral-100" />
      }
    >
      <Practice {...props} />
    </Suspense>
  );
}
