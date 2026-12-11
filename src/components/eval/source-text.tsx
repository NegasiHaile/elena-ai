"use client";

import { X } from "lucide-react";
import { countWords, MAX_TEXT } from "@/lib/limits";
import { cn } from "@/lib/utils";

/**
 * The input box shared by every task: content on top, then a bottom bar with
 * meta info on the left and the primary action on the right.
 */
export function InputPane({
  children,
  meta,
  action,
  onClear,
  className,
}: {
  children: React.ReactNode;
  meta: React.ReactNode;
  action: React.ReactNode;
  onClear?: () => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "border-(--surface-border) focus-within:border-ring focus-within:ring-ring/30 dark:bg-input/20 flex flex-1 flex-col rounded-lg border transition-[border-color,box-shadow] focus-within:ring-[3px]",
        className,
      )}
    >
      <div className="relative flex min-h-[240px] flex-1 flex-col lg:min-h-[380px]">
        {children}
        {onClear && (
          <button
            type="button"
            aria-label="Clear"
            onClick={onClear}
            className="text-foreground/60 hover:bg-muted hover:text-foreground absolute top-3 right-3 grid size-9 place-items-center rounded-full"
          >
            <X className="size-5" />
          </button>
        )}
      </div>
      <div className="flex min-h-14 items-center justify-between gap-3 px-4 pb-3">
        <div className="text-muted-foreground min-w-0 truncate font-mono text-xs tabular-nums">{meta}</div>
        {action}
      </div>
    </div>
  );
}

export function SourceText({
  value,
  onChange,
  onSubmit,
  placeholder,
  disabled,
  dir,
  maxWords,
  action,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  placeholder: string;
  disabled?: boolean;
  dir?: "ltr" | "rtl";
  maxWords: number;
  action: React.ReactNode;
}) {
  const words = countWords(value);
  const over = words > maxWords;
  return (
    <InputPane
      onClear={value && !disabled ? () => onChange("") : undefined}
      action={action}
      meta={
        <span className={cn(over && "text-destructive")} aria-live={over ? "polite" : undefined}>
          {words} / {maxWords} words{over && ` · ${words - maxWords} over`}
        </span>
      }
    >
      <textarea
        aria-label="Source text"
        value={value}
        dir={dir}
        disabled={disabled}
        maxLength={MAX_TEXT}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            onSubmit();
          }
        }}
        className="placeholder:text-muted-foreground/70 block w-full flex-1 resize-none bg-transparent py-4 pr-14 pl-5 text-[19px] leading-[1.7] outline-none disabled:opacity-60"
      />
    </InputPane>
  );
}

/**
 * Two-column workspace. Row 1: the input box (left) and the output cards
 * (right) stretch to the same height so their tops and bottoms line up.
 * Row 2 (right): domain chips, reference and buttons. `right` is the
 * <EvalPanel>, which places its own pieces into those two rows.
 */
export function WorkspaceGrid({ left, right }: { left: React.ReactNode; right: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <section className="flex min-w-0 flex-col lg:col-start-1 lg:row-start-1">{left}</section>
      {right}
    </div>
  );
}
