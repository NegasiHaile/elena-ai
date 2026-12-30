"use client";

import { CircleAlert, X } from "lucide-react";
import { MAX_TEXT } from "@/constants/limits";
import { countWords } from "@/lib/limits";
import { cn } from "@/lib/utils";
import { glide } from "./workspace-layout";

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
        // Focus shows as a border colour change only.
        "border-(--surface-border) focus-within:border-ring dark:bg-input/20 flex flex-1 flex-col overflow-hidden rounded-lg border transition-colors",
        error && "border-destructive focus-within:border-destructive",
        className,
      )}
    >
      <div
        className={cn(
          "relative flex min-h-[240px] flex-1 flex-col horizontal:lg:min-h-[380px]",
          // On top of the outputs (vertical layout): one fixed height for every task and state
          // (text, record / upload, recording, clip), so the box never changes size; text scrolls inside.
          "vertical:h-[150px] vertical:min-h-0 vertical:flex-none",
          // Large screens: the whole card (this area + the 48px bar) is as tall as an output card's minimum (220px).
          "vertical:lg:h-[172px]",
        )}
      >
        {children}
        {onClear && (
          <button
            type="button"
            aria-label="Clear"
            onClick={onClear}
            className="text-foreground/60 hover:bg-muted hover:text-foreground absolute top-2.5 right-2.5 grid size-8 place-items-center rounded-full sm:top-3 sm:right-3 sm:size-9"
          >
            <X className="size-4 sm:size-5" />
          </button>
        )}
      </div>
      <div className="flex min-h-11 items-end justify-between gap-3 pl-3 sm:min-h-12 sm:pl-4">
        {error ? (
          <p
            role="alert"
            className="text-destructive flex min-w-0 items-start gap-1.5 self-center text-xs leading-snug"
          >
            <CircleAlert className="mt-px size-3.5 shrink-0" />
            <span className="line-clamp-2">{error}</span>
          </p>
        ) : (
          <div className="text-muted-foreground min-w-0 truncate pb-3.5 font-mono text-[11px] sm:pb-4 sm:text-xs tabular-nums">
            {meta}
          </div>
        )}
        {/* The action is attached to the bottom-right corner, mirroring the output cards' model tab (but larger). */}
        <div className="shrink-0 [&>button]:h-11 [&>button]:rounded-none [&>button]:rounded-tl-lg [&>button]:px-5 [&>button]:text-sm [&>button]:font-semibold sm:[&>button]:h-12 sm:[&>button]:px-7 sm:[&>button]:text-[15px]">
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
  maxWords,
  action,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  placeholder: string;
  disabled?: boolean;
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
        // The browser follows the text: Arabic turns right to left as it is typed or pasted.
        dir="auto"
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
        className="placeholder:text-muted-foreground/70 block w-full flex-1 resize-none bg-transparent py-3 pr-12 pl-4 text-base leading-[1.7] sm:py-4 sm:pr-14 sm:pl-5 sm:text-[17px] outline-none disabled:opacity-60"
      />
    </InputPane>
  );
}

/**
 * Class for each task's outer workspace box (language bar, then <WorkspaceGrid>).
 * Vertical layout below lg (phones and tablets): the box is at least one screen
 * tall below the sticky header and the page's padding, and the output cards take
 * whatever height the language bar, input and controls leave, so Submit lands at
 * the bottom of the screen. Header + its 1px border + padding (see layout.tsx):
 * under sm 3.5rem + 2 × 1.25rem; sm–md 3.5rem + 2 × 2rem; md–lg 4rem + 2 × 2rem.
 * From lg the cards have their own min and max height instead (see eval-panel.tsx).
 */
export const WORKSPACE =
  "space-y-3 vertical:max-lg:flex vertical:max-lg:flex-col vertical:max-lg:min-h-[calc(100svh_-_6rem_-_1px)] vertical:sm:max-lg:min-h-[calc(100svh_-_7.5rem_-_1px)] vertical:md:max-lg:min-h-[calc(100svh_-_8rem_-_1px)]";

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
  // The layout comes from the CSS variants (see workspace-layout.tsx).
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-x-6 gap-y-4",
        "horizontal:lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]",
        // Vertical below lg: fills the rest of the workspace box; the outputs' row takes the spare height.
        "vertical:max-lg:flex-1 vertical:max-lg:grid-rows-[auto_1fr]",
      )}
    >
      <section
        style={glide("input").style}
        className={cn(
          "relative flex min-w-0 flex-col [view-transition-class:ws]",
          "horizontal:lg:col-start-1 horizontal:lg:row-start-1",
        )}
      >
        {left}
      </section>
      {right}
    </div>
  );
}
