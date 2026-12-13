"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { useScrollEdges } from "./use-scroll-edges";

/**
 * Horizontal tab bar that scrolls when its tabs don't fit. An arrow shows on a
 * side only while there is more to scroll that way, so the bar starts flush. The current tab
 * (`aria-current="page"`) is scrolled into view on load. Tabs are passed as
 * children: use <TabLink> from ./tab-link.
 */
export function TabStrip({
  label,
  bar = false,
  className,
  children,
}: {
  label: string;
  /**
   * One bar: shared background, tabs split by thin lines, the arrows inside.
   * It has no top border: it hangs from the line above it. Use with variant="segment" tabs.
   */
  bar?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const edges = useScrollEdges(scroller);

  useEffect(() => {
    const el = scroller.current;
    const current = el?.querySelector<HTMLElement>('[aria-current="page"]');
    // Centre the current tab without scrolling the page vertically.
    if (el && current) el.scrollLeft = current.offsetLeft - (el.clientWidth - current.offsetWidth) / 2;
  }, []);

  const scroll = (dir: -1 | 1) => {
    const el = scroller.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: "smooth" });
  };

  return (
    <div
      className={cn(
        "flex min-w-0",
        bar ? "bg-muted border-border items-stretch overflow-hidden rounded-b-md border border-t-0" : "items-center gap-1",
        className,
      )}
    >
      {edges.left && <Arrow dir={-1} bar={bar} onClick={() => scroll(-1)} label={label} />}
      <nav
        ref={scroller}
        aria-label={label}
        className={cn(
          "flex min-w-0 flex-1 items-center overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          bar ? "divide-border items-stretch divide-x" : "gap-1 sm:gap-1.5",
        )}
      >
        {children}
      </nav>
      {edges.right && <Arrow dir={1} bar={bar} onClick={() => scroll(1)} label={label} />}
    </div>
  );
}

function Arrow({ dir, bar, onClick, label }: { dir: -1 | 1; bar: boolean; onClick: () => void; label: string }) {
  const Icon = dir < 0 ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Scroll ${label.toLowerCase()} ${dir < 0 ? "left" : "right"}`}
      className={cn(
        "text-foreground/70 hover:text-foreground grid shrink-0 place-items-center transition-colors",
        bar
          ? ["border-border w-10 hover:bg-foreground/[0.06]", dir < 0 ? "border-r" : "border-l"]
          : "hover:bg-muted size-8 rounded-full",
      )}
    >
      <Icon className="size-5" />
    </button>
  );
}
