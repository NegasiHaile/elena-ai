"use client";

import { ArrowLeft, ArrowLeftRight, Check, ChevronDown, ChevronUp, History, Search } from "lucide-react";
import { Select as SelectPrimitive } from "radix-ui";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Language } from "@/constants/languages";
import { cn } from "@/lib/utils";

/* ─── State ──────────────────────────────────────────────────────────── */

const RECENT_COUNT = 3;

/** A selected language plus the short list of recent ones shown as tabs. */
export function useLanguageChoice(initial: string, initialRecents: string[]) {
  const [value, setValue] = useState(initial);
  const [recents, setRecents] = useState(() =>
    initialRecents.includes(initial) ? initialRecents : [initial, ...initialRecents].slice(0, RECENT_COUNT),
  );

  function select(code: string) {
    setValue(code);
    // Like Google Translate: a language already on the bar keeps its place,
    // a new one moves to the front.
    setRecents((prev) => (prev.includes(code) ? prev : [code, ...prev].slice(0, RECENT_COUNT)));
  }

  return { value, recents, select };
}

export type LanguageChoice = ReturnType<typeof useLanguageChoice>;

/* ─── Tabs ───────────────────────────────────────────────────────────── */

/** Underlined text tab, shared by the language bar and other option rows. */
export function tabClass(selected: boolean) {
  return cn(
    "relative h-11 shrink-0 px-2.5 text-sm font-medium whitespace-nowrap transition-colors sm:h-12 sm:px-3 sm:text-[15px]",
    "after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full",
    selected
      ? "text-brand after:bg-brand"
      : "text-foreground/75 hover:bg-muted/60 hover:text-foreground",
  );
}

/**
 * Dropdown styled like the language tabs: the trigger reads as the active
 * (underlined, brand-coloured) tab with a chevron; the menu uses the picker item style.
 */
export function TabSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  align = "end",
  alwaysLabel,
}: {
  label: string;
  align?: "start" | "end";
  /** Keep the label visible on phones (it is hidden there by default to save room). */
  alwaysLabel?: boolean;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex min-w-0 items-center gap-1">
      <span className={cn("text-muted-foreground shrink-0 text-sm sm:text-[15px]", !alwaysLabel && "hidden sm:inline")}>{label}</span>
      <SelectPrimitive.Root value={value} onValueChange={(v) => onChange(v as T)}>
        <SelectPrimitive.Trigger
          aria-label={label}
          className={cn(
            tabClass(true),
            "flex min-w-0 shrink items-center gap-1 rounded-t-md sm:gap-1.5 outline-none hover:bg-muted/60 focus-visible:bg-muted/60 data-[state=open]:bg-muted/60",
          )}
        >
          <span className="min-w-0 truncate">
            {/* The label is given directly: Radix only knows it once the menu's items have mounted, so the trigger would start blank. */}
            <SelectPrimitive.Value>{options.find((o) => o.value === value)?.label}</SelectPrimitive.Value>
          </span>
          <SelectPrimitive.Icon asChild>
            <ChevronDown className="size-4 shrink-0 transition-transform in-data-[state=open]:rotate-180" />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            align={align}
            sideOffset={6}
            className="bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-1 z-50 max-h-[min(420px,var(--radix-select-content-available-height))] min-w-[200px] overflow-hidden rounded-lg border p-1.5 shadow-lg"
          >
            <SelectPrimitive.Viewport className="max-h-[inherit] overflow-y-auto">
              {options.map((o) => (
                <SelectPrimitive.Item
                  key={o.value}
                  value={o.value}
                  className="data-[highlighted]:bg-muted data-[state=checked]:bg-brand-soft data-[state=checked]:text-brand-strong flex h-9 cursor-pointer items-center gap-2 rounded-md pr-3 pl-2 text-sm outline-none sm:h-10 sm:text-[15px] select-none"
                >
                  <span className="grid size-5 shrink-0 place-items-center">
                    <SelectPrimitive.ItemIndicator>
                      <Check className="size-4" />
                    </SelectPrimitive.ItemIndicator>
                  </span>
                  <SelectPrimitive.ItemText>{o.label}</SelectPrimitive.ItemText>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    </div>
  );
}

/* ─── Bar ────────────────────────────────────────────────────────────── */

export type SideProps = { choice: LanguageChoice; languages: Language[]; label: string };

/**
 * Language bar over the workspace. With `target` it is a pair with a swap
 * button (translation); without, a single language (ASR / TTS). The picker
 * opens as a full-width panel underneath.
 */
export function LanguageBar({
  source,
  target,
  onSelectSource,
  onSelectTarget,
  onSwap,
  extra,
}: {
  source: SideProps;
  target?: SideProps;
  onSelectSource?: (code: string) => void;
  onSelectTarget?: (code: string) => void;
  onSwap?: () => void;
  extra?: React.ReactNode;
}) {
  const [open, setOpen] = useState<"source" | "target" | null>(null);
  const root = useRef<HTMLDivElement>(null);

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

  const pickSource = onSelectSource ?? source.choice.select;
  const pickTarget = onSelectTarget ?? target?.choice.select;
  const active = open === "source" ? source : open === "target" ? target : null;

  return (
    <div ref={root} className="relative">
      <div
        className={cn(
          "gap-y-2",
          // Translation, below lg: from | swap | to grouped on the left, each as wide as its name, and
          // extra on the right after a fixed gap, using the rest of the row. It is exactly as wide as its
          // column (w-full; the gap is padding inside it), so its text truncates in that space, up to the
          // chevron. The column keeps a minimum (gap + chevron + ellipsis; more from sm, where the "Data"
          // label shows), so the chevron always shows and the languages truncate only past that.
          // The wrappers dissolve with `contents`. From lg: input / output columns of the workspace.
          target
            ? "grid grid-cols-[minmax(0,max-content)_auto_minmax(0,max-content)_minmax(4rem,1fr)] items-center gap-x-1 sm:grid-cols-[minmax(0,max-content)_auto_minmax(0,max-content)_minmax(7rem,1fr)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-x-6"
            : "flex items-center gap-x-6",
        )}
      >
        <div className={cn("flex min-w-0 items-center", target && "max-lg:contents")}>
          <Tabs
            side={source}
            compact={!!target}
            onPick={pickSource}
            open={open === "source"}
            onToggle={() => setOpen((o) => (o === "source" ? null : "source"))}
            other={target?.choice.value}
          />
          {target && onSwap && (
            <button
              type="button"
              onClick={onSwap}
              aria-label="Swap languages"
              title="Swap languages"
              className="text-foreground/70 hover:bg-muted hover:text-foreground relative z-10 grid size-9 lg:ml-auto shrink-0 place-items-center rounded-full transition-colors sm:size-10 lg:-mr-[32px]"
            >
              <ArrowLeftRight className="size-5" />
            </button>
          )}
        </div>
        <div className={cn("flex min-w-0 items-center gap-3", target ? "max-lg:contents" : "ml-auto shrink-0")}>
          {target && pickTarget && (
            <Tabs
              side={target}
              compact
              onPick={pickTarget}
              open={open === "target"}
              onToggle={() => setOpen((o) => (o === "target" ? null : "target"))}
              other={source.choice.value}
              className="pl-1 lg:pl-8"
            />
          )}
          {extra && <div className={cn("min-w-0", target ? "flex justify-end max-lg:w-full max-lg:pl-3 sm:max-lg:pl-8 lg:ml-auto lg:shrink-0" : "ml-auto shrink-0")}>{extra}</div>}
        </div>
      </div>

      {active && (
        <LanguagePicker
          key={open}
          side={active}
          other={open === "source" ? target?.choice.value : open === "target" ? source.choice.value : undefined}
          onClose={() => setOpen(null)}
          onPick={(code) => {
            (open === "source" ? pickSource : pickTarget)?.(code);
            setOpen(null);
          }}
        />
      )}
    </div>
  );
}

function Tabs({
  side,
  onPick,
  open,
  onToggle,
  className,
  compact,
  other,
}: {
  side: SideProps;
  /** Language selected on the other side: still clickable; picking it swaps the two sides. */
  other?: string;
  /** Show only the selected language until lg (translation bar, where two sides + Data share a row). */
  compact?: boolean;
  onPick: (code: string) => void;
  open: boolean;
  onToggle: () => void;
  className?: string;
}) {
  const { choice, languages, label } = side;
  const byCode = (code: string) => languages.find((l) => l.code === code);

  return (
    <div role="tablist" aria-label={label} className={cn("flex min-w-0 items-stretch", className)}>
      {choice.recents.map((code) => {
        const lang = byCode(code);
        if (!lang) return null;
        const selected = code === choice.value;
        return (
          <button
            key={code}
            type="button"
            role="tab"
            aria-selected={selected}
            title={code === other ? `${lang.name} is on the other side — choosing it swaps the languages` : undefined}
            onClick={() => onPick(code)}
            // On small screens only the selected language shows, and it may truncate so everything fits.
            className={cn(
              tabClass(selected),
              compact
                ? !selected ? "hidden lg:block" : "max-lg:min-w-0 max-lg:shrink max-lg:truncate"
                : !selected ? "hidden sm:block" : "max-sm:min-w-0 max-sm:shrink max-sm:truncate",
            )}
          >
            {lang.name}
          </button>
        );
      })}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-label={`More ${label.toLowerCase()}`}
        title="More languages"
        className={cn(
          "text-foreground/70 hover:bg-muted hover:text-foreground grid size-8 shrink-0 place-items-center self-center rounded-full transition-colors sm:ml-1 sm:size-10",
          open && "bg-muted text-foreground",
        )}
      >
        {open ? <ChevronUp className="size-5" /> : <ChevronDown className="size-5" />}
      </button>
    </div>
  );
}

function PickerItem({
  selected,
  onClick,
  title,
  icon,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={cn(
        "flex h-9 w-full items-center gap-2 rounded-md pr-3 pl-2 text-left text-sm transition-colors sm:h-10 sm:text-[15px]",
        selected ? "bg-brand-soft text-brand-strong" : "hover:bg-muted text-foreground/90",
      )}
    >
      <span className="text-muted-foreground grid size-5 shrink-0 place-items-center">
        {selected ? <Check className="size-4 text-current" /> : icon}
      </span>
      <span className="truncate">{children}</span>
    </button>
  );
}

/* ─── Picker panel ───────────────────────────────────────────────────── */

/**
 * Searchable full-width language list. `other` is the language on the other side
 * of a translation: it stays pickable and is marked ⇄, because picking it swaps
 * the two sides (as in Google Translate). `any` adds an "all languages" entry ("" code).
 */
export function LanguagePicker({
  side,
  onPick,
  onClose,
  other,
  any,
}: {
  side: SideProps;
  onPick: (code: string) => void;
  onClose: () => void;
  other?: string;
  any?: string;
}) {
  const [query, setQuery] = useState("");
  const { choice, languages, label } = side;

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return languages;
    return languages.filter((l) => l.name.toLowerCase().includes(q) || l.native.toLowerCase().includes(q) || l.code === q);
  }, [languages, query]);

  return (
    <div
      role="dialog"
      aria-label={label}
      className="bg-background animate-in fade-in slide-in-from-top-1 absolute inset-x-0 top-full z-30 mt-px overflow-hidden rounded-lg border shadow-lg duration-150"
    >
      <div className="flex items-center gap-2 border-b px-2">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close language list"
          className="text-foreground/70 hover:bg-muted hover:text-foreground grid size-9 shrink-0 place-items-center rounded-full sm:size-10"
        >
          <ArrowLeft className="size-5" />
        </button>
        <label className="flex h-12 flex-1 items-center gap-2 sm:h-14">
          <Search className="text-muted-foreground size-4 shrink-0 sm:hidden" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matches[0]) onPick(matches[0].code);
            }}
            placeholder="Search languages"
            aria-label="Search languages"
            className="placeholder:text-muted-foreground h-full w-full bg-transparent text-base outline-none"
          />
        </label>
      </div>

      <div className="max-h-[min(62vh,560px)] overflow-y-auto p-2">
        {matches.length === 0 ? (
          <p className="text-muted-foreground px-4 py-6 text-sm sm:px-6 sm:py-8">No results for “{query}”.</p>
        ) : (
          <ul className="columns-2 gap-2 sm:columns-3 md:columns-4 xl:columns-6">
            {any && !query.trim() && (
              <li className="break-inside-avoid">
                <PickerItem selected={!choice.value} onClick={() => onPick("")} title={any}>
                  {any}
                </PickerItem>
              </li>
            )}
            {matches.map((lang) => {
              const selected = lang.code === choice.value;
              const swaps = !selected && lang.code === other;
              const recent = !selected && !swaps && choice.recents.includes(lang.code);
              return (
                <li key={lang.code} className="break-inside-avoid">
                  <PickerItem
                    selected={selected}
                    onClick={() => onPick(lang.code)}
                    title={swaps ? `${lang.name} is on the other side — choosing it swaps the languages` : lang.native}
                    icon={swaps ? <ArrowLeftRight className="size-4" /> : recent ? <History className="size-4" /> : null}
                  >
                    {lang.name}
                  </PickerItem>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
