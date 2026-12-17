import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { STATIC } from "@/lib/static";
import { cn } from "@/lib/utils";

/**
 * One tab in a <TabStrip>: icon + label.
 * - `underline` (services): the current tab is marked with a brand-coloured line.
 * - `filled`: the current tab gets a filled background.
 * - `segment` (domains, in a <TabStrip bar>): one cell of the bar; the current one is filled dark.
 */
export function TabLink({
  href,
  icon: Icon,
  current,
  variant = "filled",
  children,
}: {
  href: string;
  icon?: LucideIcon;
  current: boolean;
  variant?: "underline" | "filled" | "segment";
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      scroll={false}
      // In the static build every tab is the same page with another query: nothing to prefetch.
      prefetch={STATIC ? false : undefined}
      aria-current={current ? "page" : undefined}
      className={cn(
        "flex shrink-0 items-center whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
        variant === "underline"
          ? [
              "relative h-12 gap-2 px-3 text-base font-semibold sm:h-14 sm:gap-2.5 sm:px-4 sm:text-lg",
              "after:absolute after:inset-x-0 after:bottom-0 after:h-0.5", // full width, so the first tab lines up with the bar below
              current ? "text-brand after:bg-brand" : "text-foreground/65 hover:text-foreground after:bg-transparent",
            ]
          : variant === "segment"
            ? [
                "h-10 grow justify-center gap-2 px-3 text-sm font-medium focus-visible:ring-inset sm:h-11 sm:px-4 sm:text-[15px]",
                current ? "bg-foreground text-background" : "text-foreground/75 hover:bg-foreground/[0.06] hover:text-foreground",
              ]
            : [
                "h-9 gap-2 rounded px-3 text-sm font-medium sm:h-10 sm:px-4 sm:text-[15px]",
                current ? "bg-muted text-foreground" : "text-foreground/70 hover:bg-muted/50 hover:text-foreground",
              ],
      )}
    >
      {Icon && <Icon className={cn("shrink-0", variant === "underline" ? "size-[18px] sm:size-5" : "size-4 opacity-90")} />}
      {children}
    </Link>
  );
}
