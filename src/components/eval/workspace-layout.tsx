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
const listeners = new Set<() => void>();
// Created once and reused: the snapshot is read on every render.
let wide: MediaQueryList | undefined;
const wideQuery = () => (wide ??= window.matchMedia("(min-width: 64rem)"));

function stored(): WorkspaceLayout {
  try {
    return localStorage.getItem(KEY) === "vertical" ? "vertical" : "horizontal";
  } catch {
    return "horizontal";
  }
}

function subscribe(onChange: () => void) {
  const media = wideQuery();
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
  wideQuery().matches && stored() === "vertical"
    ? "vertical"
    : "horizontal";

/** The layout in effect: "vertical" only when chosen and the screen is wide enough. */
export function useWorkspaceLayout(): WorkspaceLayout {
  return useSyncExternalStore(subscribe, snapshot, () => "horizontal");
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
  withGlide(() => listeners.forEach((l) => l()));
}

/** Top-bar button (evaluation pages, wide screens) that switches the workspace layout. */
export function LayoutToggle({ className }: { className?: string }) {
  const vertical = useWorkspaceLayout() === "vertical";
  const label = vertical
    ? "Put the input beside the outputs"
    : "Put the input above the outputs";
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
