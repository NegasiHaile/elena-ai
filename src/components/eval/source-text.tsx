"use client";

import { CircleAlert, X } from "lucide-react";
import { countWords, MAX_TEXT } from "@/lib/limits";
import { cn } from "@/lib/utils";

/**
 * The input box shared by every task: content on top, then a bottom bar with
 * meta info on the left and the primary action on the right. With `error`
 * the box turns red and the message replaces the meta info, so the box never
 * changes size.
 */
export function InputPane({
  children,
  meta,
  action,
  onClear,
  error,
  className,
}: {
  children: React.ReactNode;
  meta: React.ReactNode;
  action: React.ReactNode;
  onClear?: () => void;
  error?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "border-(--surface-border) focus-within:border-ring focus-within:ring-ring/30 dark:bg-input/20 flex flex-1 flex-col overflow-hidden rounded-lg border transition-[border-color,box-shadow] focus-within:ring-[3px]",
        error && "border-destructive focus-within:border-destructive focus-within:ring-destructive/25",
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
      <div className="flex min-h-12 items-end justify-between gap-3 pl-4">
        {error ? (
          <p role="alert" className="text-destructive flex min-w-0 items-start gap-1.5 self-center text-xs leading-snug">
            <CircleAlert className="mt-px size-3.5 shrink-0" />
            <span className="line-clamp-2">{error}</span>
          </p>
        ) : (
          <div className="text-muted-foreground min-w-0 truncate pb-4 font-mono text-xs tabular-nums">{meta}</div>
        )}
        {/* The action is attached to the bottom-right corner, mirroring the output cards' model tab (but larger). */}
        <div className="shrink-0 [&>button]:h-12 [&>button]:rounded-none [&>button]:rounded-tl-lg [&>button]:px-7 [&>button]:text-[15px] [&>button]:font-semibold">
          {action}
        </div>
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
  const extra = words - maxWords;
  const over = extra > 0;
  return (
    <InputPane
      onClear={value && !disabled ? () => onChange("") : undefined}
      action={action}
      error={over && `${words} / ${maxWords} words. Remove ${extra} ${extra === 1 ? "word" : "words"} to continue.`}
      meta={
        <span className={cn(over && "text-destructive")}>
          {words} / {maxWords} words
        </span>
      }
    >
      <textarea
        aria-label="Source text"
        aria-invalid={over || undefined}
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
 * Row 2 (right): domain chips and buttons. `right` is the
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
