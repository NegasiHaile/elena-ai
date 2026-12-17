"use client";

import { Star } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function StarRating({
  value,
  onChange,
  readOnly,
  label,
}: {
  value: number;
  onChange?: (v: number) => void;
  readOnly?: boolean;
  label: string;
}) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  return (
    <div className="flex items-center gap-2">
      <div role="radiogroup" aria-label={label} className="flex items-center" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            disabled={readOnly}
            onMouseEnter={() => !readOnly && setHover(n)}
            onClick={() => onChange?.(n)}
            className="focus-visible:ring-ring rounded-sm p-0.5 outline-none focus-visible:ring-2 disabled:cursor-default"
          >
            <Star
              // Colour sweeps in from the left when a score is set (no delay while hovering).
              style={{ transitionDelay: hover ? undefined : `${(n - 1) * 40}ms` }}
              className={cn(
                "size-5 stroke-[1.5] sm:size-[22px] transition-[color,fill] duration-300 ease-out",
                n <= shown ? "fill-brand text-brand" : "fill-transparent text-muted-foreground/60",
              )}
            />
          </button>
        ))}
      </div>
      {/* The number repeats the stars; phones leave it out for room. */}
      <span className="text-muted-foreground w-3 text-right max-sm:hidden font-mono text-sm tabular-nums">{value || ""}</span>
    </div>
  );
}
