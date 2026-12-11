"use client";

import { Pause, Play } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useId, useRef, useState } from "react";
import WaveSurfer from "wavesurfer.js";
import HoverPlugin from "wavesurfer.js/plugins/hover";
import { cn } from "@/lib/utils";

/*
 * Playback waveforms are rendered by wavesurfer.js (thin bars, brand-coloured
 * played part, hover plugin). The live recording view below is a
 * small custom canvas, since it draws a microphone stream, not a file.
 */

const LINE = 1; // live wave: line width…
const PITCH = 3; // …and spacing, matching wavesurfer's barWidth + barGap
const TIMELINE = 18; // px band for the start / end labels
const PLAY_EVENT = "qb:audio-play";

/** mm:ss, or mm:ss.cc with `decimals` fractional digits. */
function fmt(t: number, decimals = 0) {
  if (!Number.isFinite(t) || t < 0) t = 0;
  const m = Math.floor(t / 60);
  const sec = t - m * 60;
  const ss = decimals
    ? sec.toFixed(decimals).padStart(3 + decimals, "0")
    : String(Math.floor(sec)).padStart(2, "0");
  return `${String(m).padStart(2, "0")}:${ss}`;
}

/** Size a canvas for its CSS box at device pixel ratio; returns a 2D context in CSS pixels. */
function prepare(canvas: HTMLCanvasElement, width: number, height: number) {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  return ctx;
}

const cssVar = (el: Element, name: string) => getComputedStyle(el).getPropertyValue(name).trim();

/** Canvas colours can't use var(), so they are read from the theme. */
const waveColors = (el: Element) => ({ waveColor: cssVar(el, "--wave"), progressColor: cssVar(el, "--wave-played") });

function useBoxSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width: Math.floor(width), height: Math.floor(height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/* ─── Player state ───────────────────────────────────────────────────── */

/**
 * Playback for one clip, backed by a wavesurfer.js instance that renders into
 * <WaveView>. Pass the player to <WaveView>, <PlayButton> and <TimeLabel>
 * wherever they go. Only one player plays at a time.
 */
export function useAudioPlayer(src: string) {
  const id = useId();
  const { resolvedTheme } = useTheme();
  // Callback ref (set by <WaveView>), kept in state so the instance is built once it exists.
  const [el, setContainer] = useState<HTMLDivElement | null>(null);
  const ws = useRef<WaveSurfer | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    if (!el) return;
    const instance = WaveSurfer.create({
      container: el,
      url: src,
      height: "auto",
      ...waveColors(el),
      // No play line: progress is shown only by the played part's colour.
      cursorWidth: 0,
      barWidth: LINE,
      barGap: PITCH - LINE,
      barMinHeight: 1,
      normalize: true,
      dragToSeek: true,
      plugins: [
        HoverPlugin.create({
          lineColor: "color-mix(in oklab, var(--playhead) 35%, transparent)",
          lineWidth: 1,
          labelColor: "var(--wave-label)",
          labelSize: 10,
          formatTimeCallback: (t) => fmt(t, 2), // e.g. 00:02.35
        }),
      ],
    });
    ws.current = instance;
    const subs = [
      instance.on("ready", (d) => {
        setReady(true);
        setDuration(d);
      }),
      instance.on("error", () => setFailed(true)),
      instance.on("play", () => {
        window.dispatchEvent(new CustomEvent(PLAY_EVENT, { detail: id }));
        setPlaying(true);
      }),
      instance.on("pause", () => setPlaying(false)),
      instance.on("finish", () => setPlaying(false)),
      instance.on("timeupdate", (t) => setTime(t)),
      instance.on("seeking", (t) => setTime(t)), // seeks while paused emit no timeupdate
    ];
    const onOther = (e: Event) => (e as CustomEvent<string>).detail !== id && instance.pause();
    window.addEventListener(PLAY_EVENT, onOther);
    return () => {
      window.removeEventListener(PLAY_EVENT, onOther);
      subs.forEach((off) => off());
      instance.destroy();
      ws.current = null;
      setReady(false);
      setFailed(false);
      setPlaying(false);
      setTime(0);
      setDuration(0);
    };
  }, [src, id, el]);

  // Theme switch: next-themes applies its class after this effect runs, so read the colours a frame later.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (ws.current && el) ws.current.setOptions(waveColors(el));
    });
    return () => cancelAnimationFrame(frame);
  }, [resolvedTheme, el]);

  function toggle() {
    ws.current?.playPause().catch(() => setPlaying(false)); // e.g. blocked by autoplay policy
  }

  function seek(ratio: number) {
    if (!ws.current || !duration) return;
    ws.current.seekTo(Math.min(Math.max(ratio, 0), 1));
  }

  /** Move by `seconds` from the live position (not React state, which lags on fast key repeats). */
  function step(seconds: number) {
    const w = ws.current;
    if (!w || !duration) return;
    seek((w.getCurrentTime() + seconds) / duration);
  }

  return { setContainer, ready, failed, playing, time, duration, toggle, seek, step };
}

export type AudioPlayer = ReturnType<typeof useAudioPlayer>;

/* ─── Views ──────────────────────────────────────────────────────────── */

/** Waveform with time labels, playhead and hover line. Click / drag seeks, arrow keys step, Space plays. */
export function WaveView({ player, className }: { player: AudioPlayer; className?: string }) {
  const { ready, failed, time, duration, setContainer } = player;
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(time)}
      aria-valuetext={`${fmt(time)} of ${fmt(duration)}`}
      onKeyDown={(e) => {
        const delta = Math.max(duration * 0.05, 0.1);
        if (e.key === "ArrowRight") player.step(delta);
        if (e.key === "ArrowLeft") player.step(-delta);
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          player.toggle();
        }
      }}
      className={cn(
        "relative flex h-[150px] w-full cursor-crosshair flex-col overflow-hidden rounded-lg outline-none select-none focus-visible:ring-2 focus-visible:ring-brand/40",
        className,
      )}
    >
      <TimeBand duration={ready ? duration : 0} />
      <div className="relative min-h-0 flex-1">
        <div ref={setContainer} className={cn("absolute inset-0", !ready && "invisible")} />
        {!ready && (
          // Loading or undecodable: flat centre line.
          <div className={cn("absolute inset-x-0 top-1/2 h-px bg-(--wave)", !failed && "animate-pulse")} />
        )}
      </div>
    </div>
  );
}

/** Labels gap at least this many px apart, so they never collide. */
const LABEL_GAP = 46;
const LABEL_STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600];

/**
 * Time labels above the wave: start on the left, total length on the right and
 * every second in between when there is room (wide screens); on narrow screens
 * or long clips it steps by 2s, 5s, 10s… instead.
 */
function TimeBand({ duration }: { duration: number }) {
  const [box, { width }] = useBoxSize<HTMLDivElement>();
  const ticks: number[] = [];
  if (duration > 0 && width > 0) {
    const pxPerSec = width / duration;
    const step = LABEL_STEPS.find((s) => s * pxPerSec >= LABEL_GAP) ?? 1200;
    // The start/end labels are edge-aligned, so a centred tick needs extra room from them.
    const edge = LABEL_GAP + 12;
    for (let t = step; t < duration; t += step) {
      if (t * pxPerSec < edge || (duration - t) * pxPerSec < edge || fmt(t) === fmt(duration)) continue;
      ticks.push(t);
    }
  }
  const label = "absolute top-1/2 -translate-y-1/2";
  return (
    <div
      ref={box}
      className="relative shrink-0 font-mono text-[11px] whitespace-nowrap text-(--wave-label) tabular-nums"
      style={{ height: TIMELINE }}
      aria-hidden
    >
      <span className={cn(label, "left-1")}>{fmt(0)}</span>
      {ticks.map((t) => (
        <span key={t} className={cn(label, "-translate-x-1/2")} style={{ left: `${(t / duration) * 100}%` }}>
          {fmt(t)}
        </span>
      ))}
      <span className={cn(label, "right-1")}>{duration ? fmt(duration) : "--:--"}</span>
    </div>
  );
}

export function PlayButton({ player, className }: { player: AudioPlayer; className?: string }) {
  return (
    <button
      type="button"
      onClick={player.toggle}
      aria-label={player.playing ? "Pause" : "Play"}
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-full bg-brand text-brand-foreground transition-colors hover:bg-brand-hover focus-visible:ring-[3px] focus-visible:ring-brand/40 focus-visible:outline-none",
        className,
      )}
    >
      {player.playing ? <Pause className="size-3.5 fill-current" /> : <Play className="ml-0.5 size-3.5 fill-current" />}
    </button>
  );
}

export function TimeLabel({ player }: { player: AudioPlayer }) {
  return (
    <span className="text-muted-foreground font-mono text-xs whitespace-nowrap tabular-nums">
      {fmt(player.time)} / {fmt(player.duration)}
    </span>
  );
}

/** Self-contained player: full-width waveform with controls underneath. */
export function WaveformPlayer({ src, className }: { src: string; className?: string }) {
  const player = useAudioPlayer(src);
  return (
    <div className={cn("space-y-2.5", className)}>
      <WaveView player={player} />
      <div className="flex items-center gap-2.5">
        <PlayButton player={player} />
        <TimeLabel player={player} />
      </div>
    </div>
  );
}

/* ─── Live recording ─────────────────────────────────────────────────── */

/** Scrolling real-time waveform of a microphone stream, in the same frame style. */
export function LiveWave({ analyser, className }: { analyser: AnalyserNode; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [box, size] = useBoxSize<HTMLDivElement>();

  useEffect(() => {
    const el = canvas.current;
    if (!el || !size.width) return;
    const samples = new Float32Array(analyser.fftSize);
    const history = new Float32Array(Math.ceil(size.width / PITCH)); // one peak per line
    const color = cssVar(el, "--wave-played"); // live input is "being played": bold colour
    let frame = 0;
    const draw = () => {
      analyser.getFloatTimeDomainData(samples);
      let m = 0;
      for (const v of samples) if (Math.abs(v) > m) m = Math.abs(v);
      history.copyWithin(0, 1);
      history[history.length - 1] = m;

      const ctx = prepare(el, size.width, size.height);
      const mid = size.height / 2;
      const amp = size.height / 2 - 4;
      ctx.fillStyle = color;
      for (let i = 0; i < history.length; i++) {
        const y = Math.max(0.5, Math.min(1, history[i] * 1.6) * amp);
        ctx.fillRect(i * PITCH, mid - y, LINE, y * 2);
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [analyser, size]);

  return (
    <div ref={box} className={cn("relative h-[120px] overflow-hidden", className)}>
      <canvas ref={canvas} className="absolute inset-0 size-full" />
    </div>
  );
}
