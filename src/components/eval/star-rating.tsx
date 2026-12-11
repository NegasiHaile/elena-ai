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
              className={cn(
                "size-[22px] stroke-[1.5] transition-colors",
                n <= shown ? "fill-brand text-brand" : "text-muted-foreground/60",
              )}
            />
          </button>
        ))}
      </div>
      <span className="text-muted-foreground w-3 text-right font-mono text-sm tabular-nums">{value || ""}</span>
    </div>
  );
}
