"use client";

import { Info, Languages, Menu, Mic, Trophy, Volume2, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";

type NavItem = { href: string; label: string; long: string; hint: string; icon: typeof Mic };

/** Evaluation pages first, then the results and the about page. */
const EVALUATE: NavItem[] = [
  { href: "/mt", label: "MT", long: "Translation", hint: "Compare translations blind", icon: Languages },
  { href: "/asr", label: "ASR", long: "Speech to Text", hint: "Compare transcripts of speech", icon: Mic },
  { href: "/tts", label: "TTS", long: "Text to Speech", hint: "Compare synthetic voices", icon: Volume2 },
];
const MORE: NavItem[] = [
  { href: "/leaderboard", label: "Leaderboard", long: "Leaderboard", hint: "Rankings by task, language and domain", icon: Trophy },
  { href: "/about", label: "About", long: "About", hint: "Leaderboard, benchmark, private evaluation", icon: Info },
];
const ALL = [...EVALUATE, ...MORE];

export function SiteHeader() {
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const root = useRef<HTMLElement>(null);
  const current = ALL.find((item) => pathname.startsWith(item.href));

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    const onClick = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setMenu(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [menu]);

  return (
    <header ref={root} className="bg-background/90 sticky top-0 z-40 border-b backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1680px] items-center gap-3 px-4 sm:px-6 md:h-16 lg:px-12">
        <Link href="/mt" className="flex shrink-0 items-center gap-2.5" onClick={() => setMenu(false)}>
          <Logo />
          <span className="text-[17px] font-semibold tracking-tight md:text-[19px]">Quanqua Board</span>
        </Link>

        {/* Phones: the current page next to the brand. */}
        {current && (
          <span className="text-muted-foreground hidden truncate border-l pl-3 text-sm min-[400px]:block md:hidden">
            {current.long}
          </span>
        )}

        {/* Large screens: evaluation tabs, a divider, then results. */}
        <nav aria-label="Main" className="ml-auto hidden h-full items-stretch md:flex">
          {EVALUATE.map((item) => (
            <TopLink key={item.href} item={item} active={current === item} />
          ))}
          <span aria-hidden className="bg-border mx-3 my-auto h-5 w-px" />
          {MORE.map((item) => (
            <TopLink key={item.href} item={item} active={current === item} />
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1 md:ml-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMenu((m) => !m)}
            aria-expanded={menu}
            aria-controls="site-menu"
            aria-label={menu ? "Close menu" : "Open menu"}
            className="hover:bg-muted grid size-9 place-items-center rounded-md transition-colors md:hidden"
          >
            {menu ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {/* Phones: menu panel under the bar. */}
      {menu && (
        <nav
          id="site-menu"
          aria-label="Main"
          className="bg-background animate-in fade-in slide-in-from-top-1 absolute inset-x-0 top-full border-b shadow-lg duration-150 md:hidden"
        >
          <div className="space-y-4 px-4 py-4 sm:px-6">
            <MenuGroup title="Evaluate" items={EVALUATE} current={current} onPick={() => setMenu(false)} />
            <MenuGroup title="Results" items={MORE} current={current} onPick={() => setMenu(false)} />
          </div>
        </nav>
      )}
    </header>
  );
}

function TopLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      title={item.long}
      className={cn(
        "relative flex items-center gap-1.5 px-3 text-[15px] font-medium whitespace-nowrap transition-colors lg:px-3.5",
        "after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full",
        active
          ? "text-brand after:bg-brand"
          : "text-foreground/70 hover:text-foreground",
      )}
    >
      <Icon className="size-4 opacity-80" />
      {item.label}
    </Link>
  );
}

function MenuGroup({
  title,
  items,
  current,
  onPick,
}: {
  title: string;
  items: NavItem[];
  current?: NavItem;
  onPick: () => void;
}) {
  return (
    <div>
      <p className="text-muted-foreground px-2 pb-1.5 font-mono text-[11px] tracking-wider uppercase">{title}</p>
      <ul className="grid gap-1 sm:grid-cols-2">
        {items.map((item) => {
          const Icon = item.icon;
          const active = current === item;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onPick}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors",
                  active ? "bg-brand-soft" : "hover:bg-muted",
                )}
              >
                <span
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-md",
                    active ? "bg-brand text-brand-foreground" : "bg-muted text-foreground/80",
                  )}
                >
                  <Icon className="size-[18px]" />
                </span>
                <span className="min-w-0">
                  <span className={cn("block text-[15px] font-medium", active && "text-brand-strong")}>
                    {item.long}
                  </span>
                  <span className="text-muted-foreground block truncate text-[13px]">{item.hint}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Brand mark: a "Q" monogram (ring with a tail) on a terracotta tile. */
function Logo() {
  return (
    <svg viewBox="0 0 28 28" className="size-7 shrink-0" aria-hidden="true">
      <rect width="28" height="28" rx="8" className="fill-brand" />
      <circle cx="13.25" cy="13.25" r="6" fill="none" strokeWidth="3" className="stroke-brand-foreground" />
      <path d="M17.6 17.6 L21.5 21.5" strokeWidth="3" strokeLinecap="round" className="stroke-brand-foreground" />
    </svg>
  );
}
