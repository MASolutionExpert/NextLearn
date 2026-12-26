import { matchesRequirement, type PermissionKey } from "~/common/permissions/permission.utils";

import { ExpandableNavigationMenu } from "./ExpandableNavigationMenu";
import { NavigationMenuItem } from "./NavigationMenuItem";

import type { Dispatch, SetStateAction } from "react";
import type { MenuItemType } from "~/config/navigationConfig";
import type { IconName } from "~/types/shared";

type NavigationMenuProps = {
  menuItems: MenuItemType[];
  permissions: PermissionKey[];
  setIsMobileNavOpen: Dispatch<SetStateAction<boolean>>;
  expandableLabel?: string;
  expandableIcon?: IconName;
  isExpandable?: boolean;
  testId?: string;
  showNavigationLabels: boolean;
  shouldShowTooltips: boolean;
  isSidebarCollapsed: boolean;
};

export function NavigationMenu({
  menuItems,
  permissions,
  setIsMobileNavOpen,
  expandableLabel,
  expandableIcon,
  isExpandable = false,
  testId,
  showNavigationLabels,
  shouldShowTooltips,
  isSidebarCollapsed,
}: NavigationMenuProps) {
  const sharedItems = menuItems
    .map((item) => ({
      ...item,
      disabled: item.disabled || !matchesRequirement(permissions, item.accessRequirement),
    }))
    .filter((item) => !item.disabled);
  if (!sharedItems.length) return null;
  if (isExpandable) {
    return (
      <ExpandableNavigationMenu
        items={sharedItems}
        setIsMobileNavOpen={setIsMobileNavOpen}
        expandableLabel={expandableLabel}
        expandableIcon={expandableIcon as IconName}
        isExpandable={isExpandable}
        testId={testId}
        showNavigationLabels={showNavigationLabels}
        shouldShowTooltips={shouldShowTooltips}
        isSidebarCollapsed={isSidebarCollapsed}
      />
    );
  }

  return (
    // An unnamed group right after a named section sits a little apart from it; consecutive
    // unnamed groups stay together like one list.
    <menu className="flex flex-col gap-y-mds-4 2xl:h-min [[data-navigation-section]+&]:mt-mds-12">
      {sharedItems.map((item) => {
        return (
          <NavigationMenuItem
            key={item.label}
            item={item}
            setIsMobileNavOpen={setIsMobileNavOpen}
            showLabel={showNavigationLabels}
            showTooltip={shouldShowTooltips}
          />
        );
      })}
    </menu>
  );
}
