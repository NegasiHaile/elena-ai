"use client";

import { Columns2, Rows2 } from "lucide-react";
import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";

/**
 * Workspace layout, remembered in this browser and shared by every task:
 * - horizontal: the input on the left, the outputs stacked on the right (the default);
 * - vertical: the input on top, the outputs side by side below it.
 * Vertical only applies on wide screens (Tailwind's lg); narrower screens always stack.
 */
export type WorkspaceLayout = "horizontal" | "vertical";

const KEY = "elena-ai:workspace-layout";
const WIDE = "(min-width: 64rem)";
const listeners = new Set<() => void>();

function stored(): WorkspaceLayout {
  try {
    return localStorage.getItem(KEY) === "vertical" ? "vertical" : "horizontal";
  } catch {
    return "horizontal";
  }
}

function subscribe(onChange: () => void) {
  const media = window.matchMedia(WIDE);
  listeners.add(onChange);
  media.addEventListener("change", onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    media.removeEventListener("change", onChange);
    window.removeEventListener("storage", onChange);
  };
}

const snapshot = (): WorkspaceLayout =>
  window.matchMedia(WIDE).matches && stored() === "vertical"
    ? "vertical"
    : "horizontal";

/** The layout in effect: "vertical" only when chosen and the screen is wide enough. */
export function useWorkspaceLayout(): WorkspaceLayout {
  return useSyncExternalStore(subscribe, snapshot, () => "horizontal");
}

/**
 * Pieces of the workspace that glide to their new place when the layout
 * switches: put on an element with a name unique on the page (see the
 * `.ws` view-transition rules in globals.css).
 */
export const glide = (name: string) => ({
  className: "[view-transition-class:ws]",
  style: { viewTransitionName: `ws-${name}` },
});

function setLayout(layout: WorkspaceLayout) {
  try {
    localStorage.setItem(KEY, layout);
  } catch {}
  const apply = () => flushSync(() => listeners.forEach((l) => l()));
  // Animate the rearrangement where the browser can (View Transitions), unless motion is reduced.
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
  document.startViewTransition(apply);
}

/** Top-bar button (evaluation pages, wide screens) that switches the workspace layout. */
export function LayoutToggle({ className }: { className?: string }) {
  const vertical = useWorkspaceLayout() === "vertical";
  const label = vertical ? "Put the input beside the outputs" : "Put the input above the outputs";
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      className={className}
      onClick={() => setLayout(vertical ? "horizontal" : "vertical")}
    >
      {vertical ? <Columns2 /> : <Rows2 />}
    </Button>
  );
}
