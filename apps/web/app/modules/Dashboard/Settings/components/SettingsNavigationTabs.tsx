import { Building2, SlidersHorizontal, Palette, Plug, ToggleRight, UserRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import { match } from "ts-pattern";

import { Card, CardContent } from "~/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "~/components/ui/tabs";
import { TabStrip } from "~/components/ui/TabStrip";

import { SETTINGS_PAGE_HANDLES } from "../../../../../e2e/data/settings/handles";
import { SETTINGS_TAB_QUERY_PARAM, SETTINGS_TABS } from "../constants";

import type React from "react";

interface SettingsNavigationTabsProps {
  canManageSettings: boolean;
  isSupportMode?: boolean;
  hideAccountTab?: boolean;
  children?: React.ReactNode;
  accountContent?: React.ReactNode;
  integrationsContent?: React.ReactNode;
  organizationContent?: React.ReactNode;
  customizePlatformContent?: React.ReactNode;
  environmentsContent?: React.ReactNode;
  featuresContent?: React.ReactNode;
  hasConfigurationIssues?: boolean;
  hasIntegrationsAvailable?: boolean;
}

export function SettingsNavigationTabs({
  canManageSettings,
  isSupportMode = false,
  hideAccountTab = false,
  accountContent,
  integrationsContent,
  organizationContent,
  customizePlatformContent,
  environmentsContent,
  featuresContent,
  hasConfigurationIssues,
  hasIntegrationsAvailable = true,
}: SettingsNavigationTabsProps) {
  const { t, i18n } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  const adminTabs = [
    { value: SETTINGS_TABS.ORGANIZATION, label: t("settings.tabs.organization"), icon: Building2 },
    { value: SETTINGS_TABS.FEATURES, label: t("settings.tabs.features"), icon: ToggleRight },
    {
      value: SETTINGS_TABS.PLATFORM_CUSTOMIZATION,
      label: t("settings.tabs.platformCustomization"),
      icon: Palette,
    },
  ];

  const allTabs = [
    ...(!hideAccountTab
      ? [{ value: SETTINGS_TABS.ACCOUNT, label: t("settings.tabs.account"), icon: UserRound }]
      : []),
    ...(!hideAccountTab && hasIntegrationsAvailable
      ? [{ value: SETTINGS_TABS.INTEGRATIONS, label: t("settings.tabs.integrations"), icon: Plug }]
      : []),
    ...(canManageSettings ? adminTabs : []),
    ...(environmentsContent
      ? [
          {
            value: SETTINGS_TABS.ENVIRONMENTS,
            label: t("settings.tabs.environments"),
            icon: SlidersHorizontal,
          },
        ]
      : []),
  ];

  const header = <h4 className="h4 text-neutral-950">{t("settings.title")}</h4>;

  if (isSupportMode && allTabs.length === 0) {
    return (
      <div className="flex w-full flex-col gap-y-6">
        {header}
        <Card id="settings-tabs" className="w-full">
          <CardContent className="p-6">
            <p
              className="text-sm text-muted-foreground"
              data-testid={SETTINGS_PAGE_HANDLES.NO_AVAILABLE_SETTINGS}
            >
              {t("settings.supportModeNoAvailable")}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const defaultTab = allTabs[0]?.value ?? SETTINGS_TABS.ACCOUNT;
  const requestedTab = searchParams.get(SETTINGS_TAB_QUERY_PARAM);
  const activeTab = allTabs.find((tab) => tab.value === requestedTab)?.value ?? defaultTab;

  const handleTabChange = (value: string) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set(SETTINGS_TAB_QUERY_PARAM, value);
    setSearchParams(nextParams, { replace: true });
  };

  return (
    <Tabs
      activationMode="manual"
      dir={i18n.dir()}
      value={activeTab}
      onValueChange={handleTabChange}
      className="flex w-full min-w-0 max-w-full flex-col gap-y-6 bg-transparent"
    >
      {header}

      <div
        id="settings-tabs"
        data-testid={SETTINGS_PAGE_HANDLES.TABS}
        className="flex w-full min-w-0 items-center gap-1 border-b"
      >
        <TabStrip name="settings-tab" active={activeTab}>
          {" "}
          <TabsList
            aria-label={t("settings.title")}
            className="h-auto w-max min-w-max !max-w-none !overflow-visible justify-start gap-2 rounded-none bg-transparent p-0"
          >
            {allTabs.map(({ value, label, icon: Icon }) => (
              <TabsTrigger
                key={value}
                value={value}
                onMouseDown={(event) => event.preventDefault()}
                onClick={(event) => {
                  if (event.detail > 0) {
                    event.currentTarget.focus({ preventScroll: true });
                    if (activeTab !== value) handleTabChange(value);
                  }
                }}
                data-testid={match(value)
                  .with(SETTINGS_TABS.ENVIRONMENTS, () => "settings-environments-tab")
                  .with(SETTINGS_TABS.ACCOUNT, () => SETTINGS_PAGE_HANDLES.ACCOUNT_TAB)
                  .with(SETTINGS_TABS.INTEGRATIONS, () => SETTINGS_PAGE_HANDLES.INTEGRATIONS_TAB)
                  .with(SETTINGS_TABS.ORGANIZATION, () => SETTINGS_PAGE_HANDLES.ORGANIZATION_TAB)
                  .with(SETTINGS_TABS.FEATURES, () => SETTINGS_PAGE_HANDLES.FEATURES_TAB)
                  .otherwise(() => SETTINGS_PAGE_HANDLES.PLATFORM_CUSTOMIZATION_TAB)}
                className="relative gap-2 rounded-none border-b-2 border-transparent px-4 py-3 data-[state=active]:border-primary-600 data-[state=active]:bg-transparent data-[state=active]:text-primary-700 data-[state=active]:shadow-none"
              >
                <Icon className="size-4" aria-hidden="true" />
                {label}
                {hasConfigurationIssues &&
                  value ===
                    (environmentsContent
                      ? SETTINGS_TABS.ENVIRONMENTS
                      : SETTINGS_TABS.ORGANIZATION) && (
                    <span
                      className="absolute top-2 end-1 size-2 rounded-full bg-error-500"
                      data-testid={SETTINGS_PAGE_HANDLES.ORGANIZATION_WARNING_INDICATOR}
                    />
                  )}
              </TabsTrigger>
            ))}
          </TabsList>
        </TabStrip>
      </div>

      {!hideAccountTab && (
        <TabsContent
          value={SETTINGS_TABS.ACCOUNT}
          className="m-0 space-y-6"
          data-testid={SETTINGS_PAGE_HANDLES.ACCOUNT_CONTENT}
        >
          {accountContent}
        </TabsContent>
      )}

      {hasIntegrationsAvailable && (
        <TabsContent
          value={SETTINGS_TABS.INTEGRATIONS}
          className="m-0 space-y-6"
          data-testid={SETTINGS_PAGE_HANDLES.INTEGRATIONS_CONTENT}
        >
          {integrationsContent}
        </TabsContent>
      )}

      <TabsContent
        value={SETTINGS_TABS.ORGANIZATION}
        className="m-0 space-y-6"
        data-testid={SETTINGS_PAGE_HANDLES.ORGANIZATION_CONTENT}
      >
        {organizationContent}
      </TabsContent>

      <TabsContent
        value={SETTINGS_TABS.FEATURES}
        className="m-0"
        data-testid={SETTINGS_PAGE_HANDLES.FEATURES_CONTENT}
      >
        {featuresContent}
      </TabsContent>

      <TabsContent
        value={SETTINGS_TABS.PLATFORM_CUSTOMIZATION}
        className="m-0 space-y-6"
        data-testid={SETTINGS_PAGE_HANDLES.PLATFORM_CUSTOMIZATION_CONTENT}
      >
        {customizePlatformContent}
      </TabsContent>
      {environmentsContent && (
        <TabsContent value={SETTINGS_TABS.ENVIRONMENTS} className="m-0 min-w-0">
          {environmentsContent}
        </TabsContent>
      )}
    </Tabs>
  );
}
