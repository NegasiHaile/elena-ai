"use client";

import { X } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { DEMO_BAR_COOKIE } from "@/lib/demo-bar";

const noSubscribe = () => () => {};
const dismissed = () => document.cookie.split("; ").includes(`${DEMO_BAR_COOKIE}=hidden`);

/**
 * The demo strip with a close button; closing is remembered in a cookie for a year.
 * `readCookie`: check that cookie in the browser (for prerendered pages, where the server can't).
 */
export function DismissDemoBar({ children, readCookie = false }: { children: React.ReactNode; readCookie?: boolean }) {
  const [open, setOpen] = useState(true);
  const hidden = useSyncExternalStore(noSubscribe, () => readCookie && dismissed(), () => false);
  if (!open || hidden) return null;

  function close() {
    document.cookie = `${DEMO_BAR_COOKIE}=hidden; path=/; max-age=31536000; samesite=lax`;
    setOpen(false);
  }

  return (
    <div className="bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
      <div className="relative mx-auto max-w-[1680px] px-10 sm:px-12 lg:px-14">
        <p className="truncate py-1 text-center text-xs">{children}</p>
        <button
          type="button"
          onClick={close}
          aria-label="Dismiss demo notice"
          title="Dismiss"
          className="absolute top-1/2 right-2 grid size-6 -translate-y-1/2 place-items-center rounded opacity-70 transition-opacity hover:bg-amber-900/10 hover:opacity-100 sm:right-4 lg:right-10 dark:hover:bg-amber-200/10"
        >
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
