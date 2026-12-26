import { NavLink } from "@remix-run/react";

import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";
import { cn } from "~/lib/utils";

import { NavigationIcon } from "./NavigationIcon";
import { navigationItemClassName, navigationItemIconClassName } from "./navigationStyles";

import type { Dispatch, SetStateAction } from "react";
import type { MenuItemType } from "~/config/navigationConfig";

type NavigationMenuItemProps = {
  item: MenuItemType;
  setIsMobileNavOpen: Dispatch<SetStateAction<boolean>>;
  className?: string;
  showBadge?: boolean;
  showLabel?: boolean;
  showTooltip?: boolean;
};

export function NavigationMenuItem({
  item,
  setIsMobileNavOpen,
  className,
  showBadge,
  showLabel = true,
  showTooltip = false,
}: NavigationMenuItemProps) {
  return (
    <li key={item.label} className={className}>
      <Tooltip>
        <TooltipTrigger asChild>
          {/* A wrapper, not asChild on NavLink: Slot can't merge NavLink's function className. */}
          <div className="w-full">
            {item.disabled ? (
              <button
                type="button"
                disabled
                aria-disabled="true"
                aria-label={item.label}
                className={cn(
                  navigationItemClassName({ isActive: false, isCompact: !showLabel }),
                  "w-full cursor-not-allowed opacity-50",
                )}
              >
                <NavigationIcon
                  name={item.iconName}
                  className={navigationItemIconClassName(false)}
                />
                <span className={cn("truncate capitalize", !showLabel && "sr-only")}>
                  {item.label}
                </span>
              </button>
            ) : (
              <NavLink
                data-testid={item.testId}
                to={item.link}
                onClick={() => setIsMobileNavOpen(false)}
                className={({ isActive }) =>
                  navigationItemClassName({ isActive, isCompact: !showLabel })
                }
              >
                {({ isActive }) => (
                  <>
                    <NavigationIcon
                      name={item.iconName}
                      className={navigationItemIconClassName(isActive)}
                      showBadge={showBadge}
                    />
                    <span
                      className={cn(
                        "line-clamp-1 overflow-hidden truncate whitespace-nowrap capitalize",
                        {
                          "sr-only": !showLabel,
                        },
                      )}
                    >
                      {item.label}
                    </span>
                  </>
                )}
              </NavLink>
            )}
          </div>
        </TooltipTrigger>
        <TooltipContent
          side="right"
          className={cn("bg-neutral-950 capitalize text-white", {
            hidden: !showTooltip,
          })}
        >
          {item.label}
        </TooltipContent>
      </Tooltip>
    </li>
  );
}
