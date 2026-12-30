"use client";

import { Columns2 } from "lucide-react";
import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { LAYOUT_KEY as KEY } from "@/lib/workspace-layout-script";

/**
 * Workspace layout, remembered in this browser and shared by every task:
 * - horizontal: the input on the left, the outputs stacked on the right (the default);
 * - vertical: the input on top, the outputs side by side below it.
 * Both apply at every width: on narrow screens horizontal stacks everything, and
 * vertical keeps the outputs side by side in one row so they can be compared
 * without scrolling.
 *
 * The layout itself is CSS: <html data-layout> (set before the first paint by
 * LAYOUT_SCRIPT in the root layout) drives the `vertical:` / `horizontal:`
 * variants, so a reload starts in the chosen layout. The hook below is only for
 * text (labels, hints), which may follow a moment later.
 */
export type WorkspaceLayout = "horizontal" | "vertical";

const listeners = new Set<() => void>();

function stored(): WorkspaceLayout {
  try {
    return localStorage.getItem(KEY) === "vertical" ? "vertical" : "horizontal";
  } catch {
    return "horizontal";
  }
}

/** Mirror the stored layout onto <html data-layout> (what the CSS reads). */
function applyLayout() {
  const root = document.documentElement;
  if (stored() === "vertical") root.dataset.layout = "vertical";
  else delete root.dataset.layout;
}

function subscribe(onChange: () => void) {
  // Another tab switched the layout.
  const onStorage = () => {
    applyLayout();
    onChange();
  };
  listeners.add(onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** The layout chosen in this browser (horizontal until the page has hydrated). */
export function useWorkspaceLayout(): WorkspaceLayout {
  return useSyncExternalStore(subscribe, stored, () => "horizontal");
}

/**
 * Pieces of the workspace that glide to their new place (layout switch, card
 * reorder): give the element `glide(name)` (a name unique on the page) and the
 * class `[view-transition-class:ws]` (see the `.ws` rules in globals.css).
 */
export const glide = (name: string) => ({ style: { viewTransitionName: `ws-${name}` } });

/**
 * Run a state update so the `glide` pieces move smoothly to their new place:
 * a View Transition where the browser has one, unless motion is reduced.
 * Used for the layout switch and for reordering the output cards.
 */
export function withGlide(update: () => void) {
  const apply = () => flushSync(update);
  if (
    !document.startViewTransition ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return apply();
  document.startViewTransition(apply);
}

function setLayout(layout: WorkspaceLayout) {
  try {
    localStorage.setItem(KEY, layout);
  } catch {}
  withGlide(() => {
    applyLayout();
    listeners.forEach((l) => l());
  });
}

/** Top-bar button (evaluation pages, every screen size) that switches the workspace layout. */
export function LayoutToggle({ className }: { className?: string }) {
  const vertical = useWorkspaceLayout() === "vertical";
  const label = vertical
    ? "Stack the outputs"
    : "Show the outputs side by side";
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      className={className}
      onClick={() => setLayout(vertical ? "horizontal" : "vertical")}
    >
      {/* Two columns; a quarter turn makes it two rows. Same time and easing as the cards (globals.css). */}
      <Columns2 className="horizontal:rotate-90 transition-transform duration-[420ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none" />
    </Button>
  );
}
