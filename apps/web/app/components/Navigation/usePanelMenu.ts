import { PERMISSIONS } from "@repo/shared";
import { useTranslation } from "react-i18next";

import { useCurrentUser } from "~/api/queries";
import { useGlobalSettings } from "~/api/queries/useGlobalSettings";
import { useLearningPaths } from "~/api/queries/useLearningPaths";
import { useStripeConfigured } from "~/api/queries/useStripeConfigured";
import { getNavigationConfig, mapNavigationItems } from "~/config/navigationConfig";
import { usePermissions } from "~/hooks/usePermissions";
import { useLanguageStore } from "~/modules/Dashboard/Settings/Language/LanguageStore";
import { areLeaderboardsEnabled } from "~/modules/Gamification/Leaderboard/leaderboard.utils";

import type { NavigationGroups } from "~/config/navigationConfig";
export function usePanelMenu(menuItems?: NavigationGroups[]) {
  const { t } = useTranslation();
  const { permissions } = usePermissions({
    required: [PERMISSIONS.ENV_MANAGE],
  });
  const { hasAccess: canAccessLearningPathAdmin } = usePermissions({
    required: [
      PERMISSIONS.LEARNING_PATH_CREATE,
      PERMISSIONS.LEARNING_PATH_UPDATE,
      PERMISSIONS.LEARNING_PATH_UPDATE_OWN,
      PERMISSIONS.LEARNING_PATH_COURSE_UPDATE,
      PERMISSIONS.LEARNING_PATH_COURSE_UPDATE_OWN,
      PERMISSIONS.LEARNING_PATH_DELETE,
      PERMISSIONS.LEARNING_PATH_ENROLLMENT,
      PERMISSIONS.LEARNING_PATH_EXPORT,
    ],
  });
  const { hasAccess: canReadLearningPaths } = usePermissions({
    required: [PERMISSIONS.LEARNING_PATH_READ, PERMISSIONS.MANAGED_GROUP_RESULTS_READ],
  });

  const { data: isStripeConfigured } = useStripeConfigured();

  const { data: globalSettings } = useGlobalSettings();

  const language = useLanguageStore((state) => state.language);

  const { data: user } = useCurrentUser();

  const isLearningPathsEnabled = globalSettings?.learningPathsEnabled !== false;

  const { data: studentLearningPaths } = useLearningPaths(
    { page: 1, perPage: 1, language },
    {
      enabled:
        isLearningPathsEnabled && canReadLearningPaths && !canAccessLearningPathAdmin && !!user?.id,
    },
  );

  const shouldShowLearningPaths =
    canAccessLearningPathAdmin || Boolean(studentLearningPaths?.pagination.totalItems);

  if (!menuItems) {
    menuItems = mapNavigationItems(
      getNavigationConfig(t, {
        isQAEnabled: globalSettings?.QAEnabled,
        isNewsEnabled: globalSettings?.newsEnabled,
        isArticlesEnabled: globalSettings?.articlesEnabled,
        isStripeConfigured: isStripeConfigured?.enabled,
        isLearningPathsEnabled,
        shouldShowLearningPaths,
        roleSlugs: user?.roleSlugs ?? [],
        isLeaderboardsEnabled: areLeaderboardsEnabled(globalSettings),
        isGamificationEnabled: globalSettings?.gamificationEnabled === true,
        canManageTenants: Boolean(user?.isManagingTenantAdmin && !user?.isSupportMode),
        canUseAi: permissions.includes(PERMISSIONS.AI_USE),
        liveEnabled: globalSettings?.liveTrainingEnabled === true,
      }),
    );
  }

  return { menuItems, permissions, user };
}
