"use client";

import { ArrowDown, ArrowUp, Copy, Languages, Mic, Plus, Volume2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";
import type { DomainId } from "@/lib/domains";
import { MAX_REFERENCE } from "@/lib/limits";
import { MAX_BATTLE_SIZE, type Task } from "@/lib/models";
import { cn } from "@/lib/utils";
import { ActionButton, OutlineButton } from "./buttons";
import { DomainChips } from "./domain-chips";
import { StarRating } from "./star-rating";
import type { Battle } from "./use-battle";
import { PlayButton, TimeLabel, useAudioPlayer, WaveView } from "./waveform";

const SLOTS = ["A", "B", "C"];
// Audio cards keep the same 132px height as text cards: 8 + 72 + 8 body + 44 bar.
const AUDIO_BODY = "flex flex-col py-2";
const AUDIO_WAVE = "h-auto min-h-[72px] flex-1";
const TASK_ICON = { translation: Languages, asr: Mic, tts: Volume2 } satisfies Record<Task, unknown>;

export type Pager = { index: number; total: number; onPrev: () => void; onNext: () => void };

type Props = {
  task: Task;
  battle: Battle;
  domain: DomainId | null;
  onDomainChange: (d: DomainId) => void;
  pager?: Pager;
  allowReference?: boolean;
  emptyText: string;
  outputDir?: "ltr" | "rtl";
};

/** Right-hand column: 1–3 anonymous outputs, ranked by order (↑/↓) and scored with stars (one output: stars only). */
export function EvalPanel(props: Props) {
  const { state } = props.battle;
  // Fresh rating state for every round.
  const key = state.status === "rating" || state.status === "revealed" ? state.token : state.status;
  return <Panel key={key} {...props} />;
}

function Panel({ task, battle, domain, onDomainChange, pager, allowReference, emptyText, outputDir }: Props) {
  const { state, vote, reset } = battle;
  // Rounds have 1–3 outputs; before a response arrives show the maximum as placeholders.
  const count = state.status === "rating" || state.status === "revealed" ? state.outputs.length : MAX_BATTLE_SIZE;
  const [order, setOrder] = useState(() => Array.from({ length: count }, (_, i) => i)); // slot indices, top = best
  const [scores, setScores] = useState<number[]>(() => Array(count).fill(0)); // per slot
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [reference, setReference] = useState("");

  const rating = state.status === "rating";
  const revealed = state.status === "revealed";
  const locked = !rating || state.submitting;
  // Only one model supports the selection: rate it, nothing to rank.
  const solo = (rating || revealed) && count === 1;
  const missing = scores.some((s) => s === 0) ? (solo ? "Rate the output." : "Rate every output.") : !domain ? "Pick a domain." : null;
  const Icon = TASK_ICON[task];

  function move(position: number, dir: -1 | 1) {
    setOrder((prev) => {
      const next = [...prev];
      [next[position], next[position + dir]] = [next[position + dir], next[position]];
      return next;
    });
  }

  function submit() {
    if (missing || !domain) return toast.error(missing);
    vote({ ranking: order, scores, domain, reference: reference.trim() || undefined });
  }

  return (
    <>
      <ol className="flex min-w-0 flex-col gap-3.5 lg:col-start-2 lg:row-start-1" aria-label="Outputs, best first">
        {order.map((slot, position) => {
          const output = rating || revealed ? state.outputs[slot] : null;
          const result = revealed ? state.reveal.slots[slot] : null;

          const pill = (
            <span className="bg-foreground/[0.06] flex h-full max-w-[55%] min-w-0 items-center gap-1.5 rounded-tr-lg px-3 font-mono text-[13px]">
              <Icon className="size-4 shrink-0 opacity-70" />
              <span className="shrink-0">
                Model <b>{SLOTS[slot]}</b>
              </span>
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

          const controls = (
            <>
              {solo ? null : result ? (
                <span className="text-muted-foreground font-mono text-xs">#{result.rank}</span>
              ) : (
                <div className="flex w-[52px] justify-end gap-0.5">
                  {position > 0 && (
                    <IconButton label={`Move model ${SLOTS[slot]} up`} disabled={locked} onClick={() => move(position, -1)}>
                      <ArrowUp />
                    </IconButton>
                  )}
                  {position < order.length - 1 && (
                    <IconButton label={`Move model ${SLOTS[slot]} down`} disabled={locked} onClick={() => move(position, 1)}>
                      <ArrowDown />
                    </IconButton>
                  )}
                </div>
              )}
              <StarRating
                label={`Score for model ${SLOTS[slot]}`}
                value={scores[slot]}
                readOnly={locked}
                onChange={(v) => setScores((prev) => prev.map((s, i) => (i === slot ? v : s)))}
              />
            </>
          );

          const highlight = !solo && result?.rank === 1;

          if (output?.kind === "audio") {
            return <AudioCard key={slot} src={output.audio} pill={pill} controls={controls} highlight={highlight} />;
          }

          return (
            <CardFrame
              key={slot}
              pill={pill}
              controls={controls}
              highlight={highlight}
              bodyClassName={task === "tts" ? AUDIO_BODY : undefined}
              center={
                output?.kind === "text" && (
                  <button
                    type="button"
                    onClick={() => navigator.clipboard.writeText(output.text).then(() => toast.success("Copied"))}
                    className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm"
                  >
                    <Copy className="size-3.5" /> Copy
                  </button>
                )
              }
            >
              {state.status === "running" ? (
                task === "tts" ? (
                  <div className={cn("relative", AUDIO_WAVE)} aria-busy="true">
                    <div className="absolute inset-x-0 top-1/2 h-px animate-pulse bg-(--wave)" />
                  </div>
                ) : (
                  <div className="space-y-2.5 pt-1" aria-busy="true">
                    <div className="bg-foreground/10 h-4 w-full animate-pulse rounded" />
                    <div className="bg-foreground/10 h-4 w-4/5 animate-pulse rounded" />
                  </div>
                )
              ) : output ? (
                <p dir={outputDir} className="text-[17px] leading-[1.7] break-words whitespace-pre-wrap">
                  {output.text}
                </p>
              ) : task === "tts" ? (
                <div className="text-muted-foreground/60 grid min-h-[72px] flex-1 place-items-center text-[17px]">
                  {emptyText}
                </div>
              ) : (
                <p className="text-muted-foreground/60 text-[19px] leading-[1.7]">{emptyText}</p>
              )}
            </CardFrame>
          );
        })}
      </ol>

      <div className="min-w-0 space-y-4 lg:col-start-2 lg:row-start-2">
      <DomainChips value={domain} onChange={onDomainChange} disabled={revealed} />

      {referenceOpen && (
        <div className="relative">
          <Textarea
            autoFocus
            value={reference}
            maxLength={MAX_REFERENCE}
            disabled={revealed}
            onChange={(e) => setReference(e.target.value)}
            placeholder="Your reference output (optional) — what the ideal answer should be."
            className="min-h-24 pr-9 text-[15px]"
          />
          {!revealed && (
            <button
              type="button"
              aria-label="Remove reference"
              onClick={() => {
                setReference("");
                setReferenceOpen(false);
              }}
              className="text-muted-foreground hover:text-foreground absolute top-2 right-2"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {allowReference && !referenceOpen && (
          <button
            type="button"
            onClick={() => setReferenceOpen(true)}
            disabled={revealed}
            className="inline-flex h-10 items-center gap-1 text-sm font-medium text-brand hover:text-brand-hover disabled:opacity-50"
          >
            <Plus className="size-4" /> Add Reference
          </button>
        )}

        <div className="ml-auto flex items-center gap-2">
          {pager && (
            <>
              <PagerButton onClick={pager.onPrev} disabled={state.status === "running" || pager.index === 0}>
                Prev
              </PagerButton>
              <span className="min-w-12 text-center font-mono text-sm font-semibold tabular-nums">
                {pager.index + 1}/{pager.total}
              </span>
              <PagerButton onClick={pager.onNext} disabled={state.status === "running" || pager.index === pager.total - 1}>
                Next
              </PagerButton>
            </>
          )}
          {revealed ? (
            <ActionButton onClick={pager && pager.index < pager.total - 1 ? pager.onNext : reset}>
              {pager && pager.index < pager.total - 1 ? "Next prompt" : "New round"}
            </ActionButton>
          ) : (
            <ActionButton disabled={!rating || state.submitting} onClick={submit}>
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
            ? "Order outputs best to worst with ↑ ↓, give each a score, pick the domain, then submit. Models are hidden until you submit."
            : "Model names stay hidden until you submit your evaluation."}
      </p>
      </div>
    </>
  );
}

/** Card shell: content on top; bottom bar with model label, centre slot and ranking controls. */
function CardFrame({
  children,
  pill,
  center,
  controls,
  highlight,
  bodyClassName,
}: {
  children: React.ReactNode;
  pill: React.ReactNode;
  center?: React.ReactNode;
  controls: React.ReactNode;
  highlight?: boolean;
  bodyClassName?: string;
}) {
  return (
    <li
      className={cn(
        "flex min-h-[132px] flex-1 flex-col overflow-hidden rounded-lg border border-(--surface-border) bg-(--surface) transition-shadow",
        highlight && "ring-1 ring-brand/40",
      )}
    >
      <div className={cn("flex-1 px-4 pt-3.5 pb-3", bodyClassName)}>{children}</div>
      <div className="flex h-11 items-center gap-3 pr-3">
        {pill}
        <div className="flex flex-1 items-center justify-center gap-2.5">{center}</div>
        {controls}
      </div>
    </li>
  );
}

/** Audio output: full-width waveform in the body, play controls in the bar. */
function AudioCard({ src, ...frame }: { src: string; pill: React.ReactNode; controls: React.ReactNode; highlight?: boolean }) {
  const player = useAudioPlayer(src);
  return (
    <CardFrame
      {...frame}
      bodyClassName={AUDIO_BODY}
      center={
        <>
          <PlayButton player={player} />
          <TimeLabel player={player} />
        </>
      }
    >
      <WaveView player={player} className={AUDIO_WAVE} />
    </CardFrame>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="text-foreground/70 hover:text-foreground hover:bg-foreground/5 grid size-7 place-items-center rounded-md disabled:opacity-40 [&_svg]:size-[18px]"
    >
      {children}
    </button>
  );
}

function PagerButton({ onClick, disabled, children }: { onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <OutlineButton onClick={onClick} disabled={disabled}>
      {children}
    </OutlineButton>
  );
}
