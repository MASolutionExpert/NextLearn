import * as SwitchPrimitives from "@radix-ui/react-switch";
import * as React from "react";

import { cn } from "~/lib/utils";

type SwitchSize = "default" | "sm";

const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root> & { size?: SwitchSize }
>(({ className, size = "default", ...props }, ref) => (
  <SwitchPrimitives.Root
    className={cn(
      "peer inline-flex shrink-0 justify-start cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 data-[state=unchecked]:bg-input",
      {
        "h-6 w-11 data-[state=checked]:bg-primary": size === "default",
        "h-5 w-9 px-px data-[state=checked]:bg-primary-700": size === "sm",
      },
      className,
    )}
    {...props}
    ref={ref}
  >
    <SwitchPrimitives.Thumb
      className={cn(
        "pointer-events-none relative start-0 block shrink-0 rounded-full bg-background ring-0 transition-[inset-inline-start]",
        {
          "size-5 shadow-lg data-[state=checked]:start-[calc(100%-1.25rem)]": size === "default",
          "size-3.5 shadow-sm data-[state=checked]:start-[calc(100%-0.875rem)]": size === "sm",
        },
      )}
    />
  </SwitchPrimitives.Root>
));
Switch.displayName = SwitchPrimitives.Root.displayName;

export { Switch };
