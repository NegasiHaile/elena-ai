"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";
import { DOMAINS, type DomainId } from "@/constants/domains";
import { cn } from "@/lib/utils";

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

  return (
    <div className="flex items-center gap-1">
      <ScrollButton onClick={() => scroll(-1)} label="Scroll domains left">
        <ChevronLeft />
      </ScrollButton>
      <div
        ref={scroller}
        role="radiogroup"
        aria-label="Domain"
        className="flex min-w-0 flex-1 gap-2.5 overflow-x-auto scroll-smooth px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
                "h-8 shrink-0 rounded-md px-2.5 font-mono text-[13px] whitespace-nowrap shadow-[0_1px_2px_rgb(0_0_0/0.12)] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default",
                active ? "bg-foreground text-background" : "bg-muted text-foreground/80 hover:bg-muted/70",
              )}
            >
              {d.label}
            </button>
          );
        })}
      </div>
      <ScrollButton onClick={() => scroll(1)} label="Scroll domains right">
        <ChevronRight />
      </ScrollButton>
    </div>
  );
}

function ScrollButton({ onClick, label, children }: { onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="text-foreground/70 hover:text-foreground hover:bg-muted grid size-8 shrink-0 place-items-center rounded-full [&_svg]:size-5"
    >
      {children}
    </button>
  );
}
