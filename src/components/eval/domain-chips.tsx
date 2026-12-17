"use client";

import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";
import { DOMAINS, type DomainId } from "@/constants/domains";
import { cn } from "@/lib/utils";
import { useScrollEdges } from "../use-scroll-edges";

export function DomainChips({
  value,
  onChange,
  disabled,
}: {
  value: DomainId | null;
  onChange: (d: DomainId) => void;
  disabled?: boolean;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const scroll = (dir: number) => scroller.current?.scrollBy({ left: dir * 240, behavior: "smooth" });
  // An arrow only on a side with more chips to scroll to, so the bar starts flush on the left.
  const edges = useScrollEdges(scroller);

  return (
    // One bar: shared background and border, holding the arrows and the scrolling chips.
    <div className="bg-muted flex items-stretch overflow-hidden rounded-md border border-(--surface-border)">
      {edges.left && (
        <ScrollButton side="left" onClick={() => scroll(-1)} label="Scroll domains left">
          <ChevronLeft />
        </ScrollButton>
      )}
      <div
        ref={scroller}
        role="radiogroup"
        aria-label="Domain"
        // Chips split by thin vertical lines.
        className="flex min-w-0 flex-1 divide-x divide-(--surface-border) overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {DOMAINS.map((d) => {
          const active = value === d.id;
          return (
            <button
              key={d.id}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              onClick={() => onChange(d.id)}
              className={cn(
                "inline-flex h-8 shrink-0 grow items-center justify-center gap-1.5 px-3 font-mono text-xs sm:h-9 sm:px-3.5 sm:text-[13px] whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:cursor-default",
                active ? "bg-foreground text-background" : "text-foreground/80 hover:bg-foreground/[0.06] hover:text-foreground",
              )}
            >
              {d.label}
              {active && <Check aria-hidden className="animate-in fade-in zoom-in-50 size-3.5 shrink-0 duration-200" strokeWidth={2.5} />}
            </button>
          );
        })}
      </div>
      {edges.right && (
        <ScrollButton side="right" onClick={() => scroll(1)} label="Scroll domains right">
          <ChevronRight />
        </ScrollButton>
      )}
    </div>
  );
}

/** An arrow inside the bar, split from the chips by the same line as between them. */
function ScrollButton({
  side,
  onClick,
  label,
  children,
}: {
  side: "left" | "right";
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        "text-foreground/70 hover:text-foreground grid w-9 shrink-0 place-items-center border-(--surface-border) transition-colors hover:bg-foreground/[0.06] [&_svg]:size-4",
        side === "left" ? "border-r" : "border-l",
      )}
    >
      {children}
    </button>
  );
}
