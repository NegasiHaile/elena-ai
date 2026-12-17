"use client";

import { ArrowLeftRight, ChevronDown, ChevronUp } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LanguagePicker, tabClass } from "@/components/eval/language-bar";
import type { Language } from "@/constants/languages";
import { cn } from "@/lib/utils";

type Side = { key: "from" | "to" | "lang"; label: string; any: string; value: string };

/**
 * Leaderboard language filter in the style of the eval language bar:
 * translation has From ⇄ To (either may be "any"), the speech tasks one Language.
 * The searchable picker opens across the whole filter row. State lives in the URL.
 */
export function LeaderboardFilters({
  languages,
  sides,
  query,
}: {
  languages: Language[];
  sides: Side[];
  query: Record<string, string>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState<Side["key"] | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const pair = sides.length === 2;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    const onClick = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(null);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  function go(values: Partial<Record<Side["key"], string>>) {
    const next = new URLSearchParams(query);
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setOpen(null);
    router.push(`${pathname}?${next}`, { scroll: false });
  }

  const value = (key: Side["key"]) => sides.find((s) => s.key === key)?.value ?? "";
  const otherOf = (key: Side["key"]) => (key === "from" ? value("to") : key === "to" ? value("from") : undefined);

  /** Picking the language already on the other side swaps them, as in Google Translate. */
  function pick(key: Side["key"], code: string) {
    const other = otherOf(key);
    if (pair && code && code === other) return go({ from: value("to"), to: value("from") });
    go({ [key]: code });
  }

  const nameOf = (code: string) => languages.find((l) => l.code === code)?.name ?? code;
  const active = sides.find((s) => s.key === open);

  return (
    // The row this sits in is `relative`, so the picker spans the whole filter row.
    <div ref={root} className="flex min-w-0 items-center gap-1">
      {sides.map((side, i) => (
        <div key={side.key} className="flex min-w-0 items-center gap-1">
          {pair && i === 1 && (
            <button
              type="button"
              onClick={() => go({ from: value("to"), to: value("from") })}
              disabled={!value("from") && !value("to")}
              aria-label="Swap languages"
              title="Swap languages"
              className="text-foreground/70 hover:bg-muted hover:text-foreground grid size-9 shrink-0 place-items-center rounded-full transition-colors disabled:opacity-40"
            >
              <ArrowLeftRight className="size-4" />
            </button>
          )}
          <span className="text-muted-foreground shrink-0 text-sm sm:text-[15px]">{side.label}</span>
          <button
            type="button"
            onClick={() => setOpen((o) => (o === side.key ? null : side.key))}
            aria-expanded={open === side.key}
            aria-label={`${side.label}: ${side.value ? nameOf(side.value) : side.any}`}
            className={cn(tabClass(true), "flex min-w-0 shrink items-center gap-1 rounded-t-md hover:bg-muted/60", open === side.key && "bg-muted/60")}
          >
            <span className="min-w-0 truncate">{side.value ? nameOf(side.value) : side.any}</span>
            {open === side.key ? <ChevronUp className="size-4 shrink-0" /> : <ChevronDown className="size-4 shrink-0" />}
          </button>
        </div>
      ))}

      {active && (
        <LanguagePicker
          key={active.key}
          side={{
            choice: { value: active.value, recents: [], select: () => {} },
            languages,
            label: `${active.label} language`,
          }}
          any={active.any}
          other={otherOf(active.key)}
          onClose={() => setOpen(null)}
          onPick={(code) => pick(active.key, code)}
        />
      )}
    </div>
  );
}
