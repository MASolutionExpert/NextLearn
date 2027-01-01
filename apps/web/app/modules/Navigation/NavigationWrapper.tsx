import { lazy, Suspense } from "react";
import { Outlet, useLocation } from "react-router";

import { useCurrentUser } from "~/api/queries";
import { useGlobalSettings } from "~/api/queries/useGlobalSettings";
import { MobileTabBar } from "~/components/Navigation/MobileTabBar";
import { Navigation } from "~/components/Navigation/Navigation";
import { ReturnProvider } from "~/components/Navigation/returns";
import { MFAGuard } from "~/Guards/MFAGuard";
import { RouteGuard } from "~/Guards/RouteGuard";
import { useAiAccess } from "~/hooks/useAiAccess";
import { cn } from "~/lib/utils";
import { shouldHideTopbarAndSidebar } from "~/modules/Admin/Admin.layout";
import Loader from "~/modules/common/Loader/Loader";
import { GamificationRewardToasts } from "~/modules/Gamification/GamificationRewardToasts";
import { SupportModeBanner } from "~/modules/SupportMode/SupportModeBanner";

export default function NavigationWrapper() {
  const { data: features } = useGlobalSettings();
  const canUseAi = useAiAccess();
  const { data: currentUser } = useCurrentUser();
  const { pathname } = useLocation();
  // Pages leave room at the bottom for the floating phone tab bar (see index.css).
  const hasMobileTabBar = Boolean(currentUser) && !shouldHideTopbarAndSidebar(pathname);

  return (
    <ReturnProvider owner={currentUser?.id ?? ""}>
      <div
        className={cn("flex h-screen flex-col", {
          "has-mobile-tab-bar": hasMobileTabBar,
          "min-h-screen border-2 border-warning-600": currentUser?.isSupportMode,
        })}
      >
        <SupportModeBanner />
        <div className="flex flex-1 flex-col overflow-hidden 2xl:flex-row">
          {currentUser && <Navigation />}
          <MFAGuard mode="public">
            <RouteGuard>
              <>
                {/* Without this boundary a suspending page falls back to the root loader and unmounts the sidebar. */}
                <Suspense
                  fallback={
                    <div
                      role="status"
                      aria-busy="true"
                      className="flex flex-1 items-center justify-center"
                    >
                      <Loader />
                    </div>
                  }
                >
                  <Outlet />
                </Suspense>
                {currentUser && canUseAi && features?.assistantWidgetEnabled && (
                  <Suspense fallback={null}>
                    <AssistantDock actor={currentUser} />
                  </Suspense>
                )}
                {/* Mounted here, not per layout: rewards are mostly earned in lessons, and a remount marks pending rewards as already seen. */}
                {currentUser && <GamificationRewardToasts />}
              </>
            </RouteGuard>
          </MFAGuard>
        </div>
        {hasMobileTabBar && <MobileTabBar />}
      </div>
    </ReturnProvider>
  );
}

const AssistantDock = lazy(() =>
  import("~/modules/Assistant/AssistantDock").then((m) => ({ default: m.AssistantDock })),
);
