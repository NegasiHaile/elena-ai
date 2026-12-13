"use client";

import { CircleAlert, X } from "lucide-react";
import { MAX_TEXT } from "@/constants/limits";
import { countWords } from "@/lib/limits";
import { cn } from "@/lib/utils";
import { glide, useWorkspaceLayout } from "./workspace-layout";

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
  // On top of the outputs (vertical layout) the box can be shorter.
  const vertical = useWorkspaceLayout() === "vertical";
  return (
    <div
      className={cn(
        // Focus shows as a border colour change only.
        "border-(--surface-border) focus-within:border-ring dark:bg-input/20 flex flex-1 flex-col overflow-hidden rounded-lg border transition-colors",
        error && "border-destructive focus-within:border-destructive",
        className,
      )}
    >
      <div
        className={cn(
          "relative flex min-h-[240px] flex-1 flex-col",
          vertical ? "min-h-[200px]" : "lg:min-h-[380px]",
        )}
      >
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
          <p
            role="alert"
            className="text-destructive flex min-w-0 items-start gap-1.5 self-center text-xs leading-snug"
          >
            <CircleAlert className="mt-px size-3.5 shrink-0" />
            <span className="line-clamp-2">{error}</span>
          </p>
        ) : (
          <div className="text-muted-foreground min-w-0 truncate pb-4 font-mono text-xs tabular-nums">
            {meta}
          </div>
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
      error={
        over &&
        `${words} / ${maxWords} words. Remove ${extra} ${extra === 1 ? "word" : "words"} to continue.`
      }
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
 * The workspace. Horizontal (default): two columns; row 1 has the input box
 * (left) and the output cards (right), stretched to the same height so their
 * tops and bottoms line up, and row 2 (right) has the domain chips and buttons.
 * Vertical: one column, with the input on top, the output cards side by side,
 * then the chips and buttons. `right` is the <EvalPanel>, which places its own
 * pieces into those rows. The layout toggle is in the site header.
 */
export function WorkspaceGrid({
  left,
  right,
}: {
  left: React.ReactNode;
  right: React.ReactNode;
}) {
  const layout = useWorkspaceLayout();
  const vertical = layout === "vertical";
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-x-6 gap-y-4",
        !vertical && "lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]",
      )}
    >
      <section
        style={glide("input").style}
        className={cn(
          "relative flex min-w-0 flex-col [view-transition-class:ws]",
          !vertical && "lg:col-start-1 lg:row-start-1",
        )}
      >
        {left}
      </section>
      {right}
    </div>
  );
}
