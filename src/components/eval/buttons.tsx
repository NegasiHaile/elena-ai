import { cn } from "@/lib/utils";

/** The one primary action style used everywhere (also exported for links). */
export const actionClass =
  "inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm sm:h-10 sm:px-5 font-medium whitespace-nowrap text-brand-foreground transition-[color,background-color,opacity] duration-200 outline-none hover:bg-brand-hover focus-visible:ring-[3px] focus-visible:ring-brand/40 disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4";

export function ActionButton({ className, ...props }: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(actionClass, className)}
      {...props}
    />
  );
}

/** Secondary action: same shape, outlined. */
export function OutlineButton({ className, ...props }: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "border-input bg-background text-foreground hover:bg-muted inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md border px-4 text-sm sm:h-10 sm:px-5 font-medium whitespace-nowrap transition-[color,background-color,border-color,opacity] duration-200 outline-none focus-visible:ring-[3px] focus-visible:ring-brand/40 disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4",
        className,
      )}
      {...props}
    />
  );
}
