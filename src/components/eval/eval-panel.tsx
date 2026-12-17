"use client";

import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Copy,
  Languages,
  Mic,
  Volume2,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import type { DomainId } from "@/constants/domains";
import { MAX_BATTLE_SIZE } from "@/lib/models";
import { type Task } from "@/constants/services";
import { cn } from "@/lib/utils";
import { ActionButton, OutlineButton } from "./buttons";
import { DomainChips } from "./domain-chips";
import { StarRating } from "./star-rating";
import { glide, useWorkspaceLayout, withGlide } from "./workspace-layout";
import type { BattleOutput } from "@/lib/inference/types";
import type { Battle } from "./use-battle";
import { PlayerRow, useAudioPlayer, WaveSlot, WaveView } from "./waveform";

const SLOTS = ["A", "B", "C"];
// Audio cards keep the same 132px height as text cards: 8 + 72 + 8 body + 44 bar.
const AUDIO_BODY = "flex flex-col py-2";
const AUDIO_WAVE = "h-auto min-h-[72px] flex-1";
const TASK_ICON = {
  translation: Languages,
  asr: Mic,
  tts: Volume2,
} satisfies Record<Task, unknown>;

export type Pager = {
  index: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
};

type Props = {
  task: Task;
  battle: Battle;
  domain: DomainId | null;
  onDomainChange: (d: DomainId) => void;
  pager?: Pager;
  emptyText: string;
  outputDir?: "ltr" | "rtl";
};

/** Right-hand column: 1–3 anonymous outputs, ranked by order (↑/↓) and scored with stars (one output: stars only). */
export function EvalPanel(props: Props) {
  const { state } = props.battle;
  const arrived =
    state.status === "rating" || state.status === "revealed"
      ? state.outputs.length
      : null;
  // Placeholder cards keep the last round's count (the maximum at first), so the
  // layout only changes when real outputs arrive.
  const [placeholders, setPlaceholders] = useState(MAX_BATTLE_SIZE);
  if (arrived !== null && arrived !== placeholders) setPlaceholders(arrived);
  // The last round's outputs stay on screen (dimmed, disabled) while the next round runs.
  // A deliberate "New round" (or a failed run) returns to idle and clears them,
  // and a fresh run (e.g. another language) doesn't show them.
  const [previous, setPrevious] = useState<{ outputs: BattleOutput[]; token: string } | null>(null);
  if ((state.status === "rating" || state.status === "revealed") && state.outputs !== previous?.outputs)
    setPrevious({ outputs: state.outputs, token: state.token });
  if (state.status === "idle" && previous) setPrevious(null);
  const stale = state.status === "running" && !state.fresh ? previous : null;
  // A fresh panel (order, scores) for every round. While the next round loads, the
  // previous round keeps its panel, so its cards stay in place and its audio isn't
  // fetched and decoded again.
  const key =
    state.status === "rating" || state.status === "revealed"
      ? state.token
      : (stale?.token ?? state.status);
  return (
    <Panel
      key={key}
      {...props}
      placeholders={placeholders}
      stale={stale?.outputs ?? null}
    />
  );
}

function Panel({
  task,
  battle,
  domain,
  onDomainChange,
  pager,
  emptyText,
  outputDir,
  placeholders,
  stale,
}: Props & { placeholders: number; stale: BattleOutput[] | null }) {
  const { state, vote, reset } = battle;
  // Rounds have 1–3 outputs; until they arrive, show the placeholder count.
  const count =
    state.status === "rating" || state.status === "revealed"
      ? state.outputs.length
      : placeholders;
  const [order, setOrder] = useState(() =>
    Array.from({ length: count }, (_, i) => i),
  ); // slot indices, top = best
  const [scores, setScores] = useState<number[]>(() => Array(count).fill(0)); // per slot

  const rating = state.status === "rating";
  const revealed = state.status === "revealed";
  const locked = !rating || state.submitting;
  // Only one model supports the selection: rate it, nothing to rank.
  const solo = (rating || revealed) && count === 1;
  const missing = scores.some((s) => s === 0)
    ? solo
      ? "Rate the output."
      : "Rate every output."
    : !domain
      ? "Pick a domain."
      : null;
  const Icon = TASK_ICON[task];
  // Vertical layout: the outputs sit side by side, so the order runs left (best) to right.
  // Only text comes from the hook; the arrow icons and the layout follow the CSS
  // variants, so a reload starts in the chosen layout.
  const vertical = useWorkspaceLayout() === "vertical";
  const [earlier, later, arrows] = vertical
    ? ["left", "right", "← →"]
    : ["up", "down", "↑ ↓"];

  function move(position: number, dir: -1 | 1) {
    // The two cards swap places smoothly (see withGlide).
    withGlide(() =>
      setOrder((prev) => {
        const next = [...prev];
        [next[position], next[position + dir]] = [
          next[position + dir],
          next[position],
        ];
        return next;
      }),
    );
  }

  function submit() {
    if (missing || !domain) return toast.error(missing);
    // The final ranking goes by stars first; equal stars keep their order on screen (top = better).
    // The revealed #1, #2, … and the leaderboard both follow it.
    const ranking = [...order].sort((a, b) => scores[b] - scores[a]);
    vote({ ranking, scores, domain });
  }

  return (
    // Horizontal: no box of its own (`contents`), so the outputs and the controls take their
    // own cells of the workspace grid. Vertical: one column, the outputs taking the spare
    // height (on phones the workspace fills the screen; see WORKSPACE in source-text.tsx).
    <div className="horizontal:contents vertical:flex vertical:flex-col vertical:gap-4">
      <ol
        className={cn(
          "min-w-0 gap-3.5",
          "horizontal:flex horizontal:flex-col horizontal:lg:col-start-2 horizontal:lg:row-start-1",
          // One row at every width, even on a phone, so the outputs can be compared side by side.
          "vertical:grid vertical:flex-1 vertical:auto-cols-[minmax(0,1fr)] vertical:grid-flow-col",
        )}
        aria-label="Outputs, best first"
      >
        {order.map((slot, position) => {
          // While the next round runs, the previous outputs stay in place, dimmed.
          const fresh = rating || revealed ? state.outputs[slot] : null;
          const old = !fresh && stale ? (stale[slot] ?? null) : null;
          const output = fresh ?? old;
          const result = revealed ? state.reveal.slots[slot] : null;

          const pill = (
            // Compact corner tab: shorter than the bar, tight padding, bold label.
            // Narrow cards: top-left corner instead.
            <span
              className="bg-foreground/[0.09] text-foreground flex h-7 max-w-[55%] min-w-0 items-center gap-1 self-end rounded-tr-md px-2 font-mono text-xs font-semibold sm:h-8 sm:px-2.5 sm:text-[13px] @max-sm:col-start-1 @max-sm:row-start-1 @max-sm:h-7 @max-sm:max-w-full @max-sm:self-start @max-sm:justify-self-start @max-sm:rounded-tr-none @max-sm:rounded-br-md @max-sm:px-2"
            >
              <Icon className="size-3.5 shrink-0 @max-sm:hidden" />
              <span className="shrink-0">Model {SLOTS[slot]}</span>
              {result && (
                <a
                  href={result.model.url}
                  target="_blank"
                  rel="noreferrer"
                  title={`${result.model.org} · ${result.model.license} · ${result.rating} Elo`}
                  className="animate-in fade-in truncate font-sans font-medium underline-offset-4 duration-300 hover:underline"
                >
                  · {result.model.name} {result.model.params}
                </a>
              )}
            </span>
          );

          const rank = solo ? null : result ? (
            <span className="text-muted-foreground animate-in fade-in zoom-in-75 font-mono text-xs duration-300">
              #{result.rank}
            </span>
          ) : (
            // Both arrows keep their place; the one that doesn't apply (first or last card) fades out.
            // Narrow cards: the arrows sit at the card's edges, each on the side it moves the card to.
            <div className="flex w-[58px] justify-end gap-0.5 @max-sm:w-full @max-sm:justify-between">
              <IconButton
                label={`Move model ${SLOTS[slot]} ${earlier}`}
                disabled={locked}
                hidden={position === 0}
                onClick={() => move(position, -1)}
              >
                <ArrowUp className="vertical:hidden" />
                <ArrowLeft className="horizontal:hidden" />
              </IconButton>
              <IconButton
                label={`Move model ${SLOTS[slot]} ${later}`}
                disabled={locked}
                hidden={position === order.length - 1}
                onClick={() => move(position, 1)}
              >
                <ArrowDown className="vertical:hidden" />
                <ArrowRight className="horizontal:hidden" />
              </IconButton>
            </div>
          );

          const stars = (
            <StarRating
              label={`Score for model ${SLOTS[slot]}`}
              // A finished round's stars clear while the next one loads.
              value={rating || revealed ? scores[slot] : 0}
              readOnly={locked}
              onChange={(v) =>
                setScores((prev) => prev.map((s, i) => (i === slot ? v : s)))
              }
            />
          );

          const highlight = !solo && result?.rank === 1;

          if (output?.kind === "audio") {
            return (
              <AudioCard
                slot={slot}
                key={slot}
                src={output.audio}
                pill={pill}
                rank={rank}
                stars={stars}
                highlight={highlight}
                stale={!!old}
              />
            );
          }

          return (
            <CardFrame
              key={slot}
              slot={slot}
              pill={pill}
              rank={rank}
              stars={stars}
              highlight={highlight}
              stale={!!old}
              bodyClassName={task === "tts" ? AUDIO_BODY : undefined}
              center={
                output?.kind === "text" && (
                  <button
                    type="button"
                    onClick={() =>
                      navigator.clipboard
                        .writeText(output.text)
                        .then(() => toast.success("Copied"))
                    }
                    className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-[13px] sm:text-sm"
                  >
                    <Copy className="size-3.5" />
                    {/* Phones and side-by-side cards are narrow: icon only. */}
                    <span className="max-sm:sr-only vertical:sr-only">Copy</span>
                  </button>
                )
              }
            >
              {output?.kind === "text" ? (
                <p
                  dir={outputDir}
                  className="text-base leading-[1.7] break-words whitespace-pre-wrap sm:text-[17px]"
                >
                  {output.text}
                </p>
              ) : state.status === "running" ? (
                task === "tts" ? (
                  <div className={AUDIO_WAVE} aria-busy="true">
                    <WaveSlot className="h-full" />
                  </div>
                ) : (
                  <div className="space-y-2.5 pt-1" aria-busy="true">
                    <div className="bg-foreground/10 h-4 w-full animate-pulse rounded" />
                    <div className="bg-foreground/10 h-4 w-4/5 animate-pulse rounded" />
                  </div>
                )
              ) : task === "tts" ? (
                // Empty audio card: the placeholder wave, still (it pulses while loading).
                <div className={AUDIO_WAVE}>
                  <WaveSlot className="h-full" animated={false} />
                  <span className="sr-only">{emptyText}</span>
                </div>
              ) : (
                <p className="text-muted-foreground/60 text-base leading-[1.7] sm:text-[17px]">
                  {emptyText}
                </p>
              )}
            </CardFrame>
          );
        })}
      </ol>

      <div
        style={glide("controls").style}
        className={cn(
          "min-w-0 space-y-4 [view-transition-class:ws]",
          "horizontal:lg:col-start-2 horizontal:lg:row-start-2",
        )}
      >
        <DomainChips
          value={domain}
          onChange={onDomainChange}
          disabled={revealed}
        />

        {/* Prev / Next through the samples on the left, the round's action on the right. */}
        <div className="flex flex-wrap items-center gap-3">
          {pager && (
            <div className="flex items-center gap-2">
              <OutlineButton
                onClick={pager.onPrev}
                disabled={state.status === "running" || pager.index === 0}
              >
                Prev
              </OutlineButton>
              <span className="min-w-12 text-center font-mono text-sm font-semibold tabular-nums">
                {pager.index + 1}/{pager.total}
              </span>
              <OutlineButton
                onClick={pager.onNext}
                disabled={
                  state.status === "running" || pager.index === pager.total - 1
                }
              >
                Next
              </OutlineButton>
            </div>
          )}
          <div className="ml-auto flex items-center gap-2">
            {revealed ? (
              <ActionButton
                onClick={
                  pager && pager.index < pager.total - 1 ? pager.onNext : reset
                }
              >
                {pager && pager.index < pager.total - 1
                  ? "Next prompt"
                  : "New round"}
              </ActionButton>
            ) : (
              <ActionButton
                disabled={!rating || state.submitting}
                onClick={submit}
              >
                {rating && state.submitting ? "Submitting…" : "Submit"}
              </ActionButton>
            )}
          </div>
        </div>

        <p className="text-muted-foreground text-xs">
          {revealed
            ? "Thanks — your evaluation was recorded. Model names are now revealed."
            : rating && solo
              ? "Only one model supports this language so far: give it a score, pick the domain, then submit. The model is hidden until you submit."
              : rating
                ? `Order outputs best to worst with ${arrows}, give each a score, pick the domain, then submit. Models are hidden until you submit.`
                : "Model names stay hidden until you submit your evaluation."}{" "}
          <Link
            href="/guide"
            className="text-foreground/80 hover:text-foreground underline underline-offset-2"
          >
            How to evaluate
          </Link>
        </p>
      </div>
    </div>
  );
}

/**
 * Card shell: content on top; bottom bar with model label, centre slot, ordering
 * arrows and stars. A narrow card (side by side on a phone) is laid out as a grid
 * instead: model tab and copy on top, the content, then the stars, then the
 * arrows at the card's edges. A very narrow one (three on a phone) shrinks the stars.
 */
function CardFrame({
  slot,
  children,
  pill,
  center,
  rank,
  stars,
  highlight,
  stale,
  bodyClassName,
}: {
  children: React.ReactNode;
  pill: React.ReactNode;
  center?: React.ReactNode;
  /** Ordering arrows, or the revealed rank. */
  rank: React.ReactNode;
  stars: React.ReactNode;
  highlight?: boolean;
  /** Previous round's output, shown while the next round loads. */
  stale?: boolean;
  bodyClassName?: string;
  /** Slot index (A = 0), naming the card for the layout switch's animation. */
  slot: number;
}) {
  return (
    <li
      style={glide(`card-${slot}`).style}
      className={cn(
        // Side by side (vertical layout) the cards are narrow, so they get taller to read as output cards;
        // on phones they also stretch to the spare screen height (see WORKSPACE in source-text.tsx).
        // Large screens: at most 400px, so a long output scrolls inside its card and Submit stays in view.
        "@container flex min-h-[132px] vertical:min-h-[220px] vertical:lg:max-h-[400px] flex-1 flex-col overflow-hidden rounded-lg border border-(--surface-border) bg-(--surface) transition-shadow duration-300 [view-transition-class:ws]",
        highlight && "ring-1 ring-brand/40",
      )}
    >
      {/* The grid for narrow cards; the bar below becomes `contents` there, so its pieces are placed directly. */}
      <div className="flex min-h-0 flex-1 flex-col @max-sm:grid @max-sm:grid-cols-[minmax(0,1fr)_auto] @max-sm:grid-rows-[auto_minmax(0,1fr)_auto_auto]">
        <div
          aria-busy={stale || undefined}
          // The previous round's output, kept while the next one loads, is disabled: no play, seek or copy.
          inert={stale}
          // A long output scrolls inside the card, so the footer (label, ranking, stars) always stays visible.
          className={cn(
            "min-h-0 flex-1 overflow-y-auto px-4 pt-3.5 pb-3 transition-[opacity,filter] @max-sm:col-span-2 @max-sm:row-start-2 @max-sm:px-3 @max-sm:pt-2 @max-[9rem]:px-2",
            stale && "pointer-events-none animate-pulse opacity-45 grayscale",
            bodyClassName,
          )}
        >
          {children}
        </div>
        {/* The Model tab sits in the card's bottom corner; everything else shares its height and centre line.
            Narrow cards: tab and copy on top, stars, then the arrows (grid rows 1, 3, 4). */}
        <div className="flex h-10 shrink-0 items-end gap-3 pr-2.5 sm:h-11 sm:pr-3 @max-sm:contents">
          {pill}
          <div className="flex h-7 flex-1 items-center justify-center gap-2.5 sm:h-8 @max-sm:col-start-2 @max-sm:row-start-1 @max-sm:h-7 @max-sm:justify-end @max-sm:pr-2.5">
            {center}
          </div>
          {rank && (
            <div className="flex h-7 shrink-0 items-center sm:h-8 @max-sm:col-span-2 @max-sm:row-start-4 @max-sm:justify-center @max-sm:px-1.5 @max-sm:pb-1.5">
              {rank}
            </div>
          )}
          <div className="flex h-7 shrink-0 items-center sm:h-8 @max-sm:col-span-2 @max-sm:row-start-3 @max-sm:h-9 @max-sm:justify-center @max-[9rem]:[&_button]:p-0 @max-[9rem]:[&_svg]:size-4">
            {stars}
          </div>
        </div>
      </div>
    </li>
  );
}

/** Audio output: waveform with its play button on the right, in the body. */
function AudioCard({
  src,
  ...frame
}: {
  src: string;
  slot: number;
  pill: React.ReactNode;
  rank: React.ReactNode;
  stars: React.ReactNode;
  highlight?: boolean;
  stale?: boolean;
}) {
  const player = useAudioPlayer(src);
  return (
    <CardFrame {...frame} bodyClassName={AUDIO_BODY}>
      <PlayerRow player={player} className={AUDIO_WAVE}>
        <WaveView player={player} className="h-auto" />
      </PlayerRow>
    </CardFrame>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  hidden,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  /** Faded out and out of reach, but still holding its place. */
  hidden?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={hidden ? undefined : label}
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
      onClick={onClick}
      disabled={disabled || hidden}
      className={cn(
        "text-foreground/70 hover:text-foreground hover:bg-foreground/5 grid size-7 place-items-center rounded-md transition-[color,background-color,opacity,scale] duration-200 disabled:opacity-40 [&_svg]:size-[18px]",
        hidden && "pointer-events-none scale-75 opacity-0 disabled:opacity-0",
      )}
    >
      {children}
    </button>
  );
}
