"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Horizontal tab bar that scrolls when its tabs don't fit, with arrows at the
 * ends (faded when there is nothing more that way). The current tab
 * (`aria-current="page"`) is scrolled into view on load. Tabs are passed as
 * children: use <TabLink> from ./tab-link.
 */
export function TabStrip({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const update = () =>
      setEdges({ start: el.scrollLeft <= 1, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 });
    const current = el.querySelector<HTMLElement>('[aria-current="page"]');
    if (current) {
      // Centre the current tab without scrolling the page vertically.
      el.scrollLeft = current.offsetLeft - (el.clientWidth - current.offsetWidth) / 2;
    }
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, []);

  const scroll = (dir: -1 | 1) => {
    const el = scroller.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: "smooth" });
  };
  const fits = edges.start && edges.end;

  return (
    <div className={cn("flex min-w-0 items-center gap-1", className)}>
      {!fits && <Arrow dir={-1} disabled={edges.start} onClick={() => scroll(-1)} label={label} />}
      <nav
        ref={scroller}
        aria-label={label}
        className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto scroll-smooth [scrollbar-width:none] sm:gap-1.5 [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </nav>
      {!fits && <Arrow dir={1} disabled={edges.end} onClick={() => scroll(1)} label={label} />}
    </div>
  );
}

function Arrow({ dir, disabled, onClick, label }: { dir: -1 | 1; disabled: boolean; onClick: () => void; label: string }) {
  const Icon = dir < 0 ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={`Scroll ${label.toLowerCase()} ${dir < 0 ? "left" : "right"}`}
      className="text-foreground/70 hover:text-foreground hover:bg-muted grid size-8 shrink-0 place-items-center rounded-full transition-opacity disabled:opacity-30 disabled:hover:bg-transparent"
    >
      <Icon className="size-5" />
    </button>
  );
}
