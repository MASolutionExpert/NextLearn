import * as Direction from "@radix-ui/react-direction";
import { NavLink, useLocation } from "react-router";

import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";
import { cn } from "~/lib/utils";

import { NavigationIcon } from "./NavigationIcon";
import { navigationItemClassName, navigationItemIconClassName } from "./navigationStyles";
import { section } from "./returns";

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
  const { pathname } = useLocation();
  const selected = section(pathname) === item.link;
  const direction = Direction.useDirection();
  if (item.disabled) return null;
  return (
    <li key={item.label} className={className}>
      <Tooltip>
        <TooltipTrigger asChild>
          {/* A wrapper, not asChild on NavLink: Slot can't merge NavLink's function className. */}
          <div className="w-full">
            <NavLink
              data-testid={item.testId}
              to={item.link}
              onClick={() => setIsMobileNavOpen(false)}
              className={({ isActive }) =>
                navigationItemClassName({ isActive: isActive || selected, isCompact: !showLabel })
              }
            >
              {({ isActive }) => (
                <>
                  <NavigationIcon
                    name={item.iconName}
                    className={navigationItemIconClassName(isActive || selected)}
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
          </div>
        </TooltipTrigger>
        <TooltipContent
          side={direction === "rtl" ? "left" : "right"}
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
