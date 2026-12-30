"use client";

import { Tooltip as TooltipPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

/** A small hint above `children` (one button or link) on hover and keyboard focus. */
export function Tooltip({ text, children, className }: { text: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <TooltipPrimitive.Provider delayDuration={150}>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            sideOffset={6}
            collisionPadding={8}
            className={cn(
              "bg-foreground text-background animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-1 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 z-50 flex max-w-64 origin-(--radix-tooltip-content-transform-origin) items-center gap-1.5 rounded-md px-2 py-1 text-[11px] leading-snug font-medium shadow-lg duration-150 select-none [&_svg]:shrink-0",
              className,
            )}
          >
            {text}
            <TooltipPrimitive.Arrow width={9} height={4} className="fill-foreground" />
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}
