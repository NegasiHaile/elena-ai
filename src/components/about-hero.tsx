import { ArrowUpLeft, ArrowUpRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { GitHubMark } from "@/components/github-mark";
import { APP_MAINTAINER, APP_NAME, APP_NAME_MEANING } from "@/constants/app";
import { DEFAULT_SERVICE, SERVICES } from "@/constants/services";
import { cn } from "@/lib/utils";

/**
 * The About page's opening panel: brand colour, the title in the middle, and
 * the two actions attached to its bottom corners.
 */
export function AboutHero() {
  return (
    <section className="bg-brand text-brand-foreground relative rounded-t-lg px-5 pt-4 pb-16 sm:px-8 sm:pt-6 sm:pb-20">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <p className="font-mono text-xs tracking-wider text-white/75 uppercase">
          About
        </p>
        <p className="flex items-center gap-2 text-sm text-white/85">
          Maintained by
          <a
            href={APP_MAINTAINER.url}
            target="_blank"
            rel="noreferrer"
            className="text-brand inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-semibold shadow-sm transition-transform hover:-translate-y-px"
          >
            <GitHubMark className="size-4" />
            {APP_MAINTAINER.name}
          </a>
        </p>
      </div>

      <div className="mx-auto space-y-4 py-8 text-center sm:py-10">
        <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl sm:leading-[1.1]">
          <i>Which AI model works best for each African language and task?</i>{" "}
          Judged by the people who speak them.
        </h1>
        <p className="mx-auto max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
          <b>{APP_NAME}</b> is a leaderboard for MT, ASR and TTS, a benchmark
          built from human judgements, and private benchmarking that keeps test
          data uncontaminated.
        </p>
        <p className="text-sm text-white/70 italic sm:text-[15px]">{APP_NAME_MEANING}</p>
      </div>

      <CornerAction
        side="left"
        href={SERVICES[DEFAULT_SERVICE].href}
        icon={ArrowUpRight}
      >
        Start evaluating
      </CornerAction>
      <CornerAction side="right" href="/leaderboard" icon={ArrowUpLeft}>
        View leaderboard
      </CornerAction>
    </section>
  );
}

/**
 * A button attached to the panel's bottom corner, like the Translate button in
 * its card: flush with the edges, rounded only on the corner facing inwards.
 * Transparent with white text and a white border on the sides facing into the
 * panel; on hover it fills with the theme's background colour.
 */
function CornerAction({
  side,
  href,
  icon: Icon,
  children,
}: {
  side: "left" | "right";
  href: string;
  icon: LucideIcon;
  children: string;
}) {
  const left = side === "left";
  return (
    <Link
      href={href}
      className={cn(
        "text-brand-foreground hover:bg-background hover:text-foreground focus-visible:bg-background focus-visible:text-foreground absolute bottom-0 border-t-2 border-white hover:border-transparent focus-visible:border-transparent inline-flex h-10 items-center gap-1.5 px-3 text-xs sm:h-11 sm:text-[13px] font-semibold whitespace-nowrap transition-colors outline-none min-[380px]:px-4 min-[380px]:text-sm sm:h-14 sm:gap-3 sm:px-9 sm:text-lg [&_svg]:hidden [&_svg]:size-3.5 min-[380px]:[&_svg]:block sm:[&_svg]:size-5",
        // Same labels on every screen: on the narrowest phones the text is smaller and the arrow hidden so both fit.
        // The border only on the sides facing into the panel.
        left
          ? "left-0 rounded-tr-2xl border-r-2"
          : "right-0 rounded-tl-2xl border-l-2",
      )}
    >
      {left && <Icon />}
      {children}
      {!left && <Icon />}
    </Link>
  );
}
