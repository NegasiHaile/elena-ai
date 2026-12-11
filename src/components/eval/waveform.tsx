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
 * <WaveView>. Pass the player to <WaveView> and <PlayButton>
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
          // Loading (pulsing) or undecodable (still): a muted placeholder wave.
          <WaveSkeleton className="absolute inset-0" animated={!failed} />
        )}
      </div>
    </div>
  );
}

/** Px per label step: a ~34px "00:00" label plus clear space, also clear of the edge labels. */
const LABEL_GAP = 80;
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
    for (let t = step; t < duration; t += step) {
      // Skip a tick that would crowd (or repeat) the right-aligned end label.
      if ((duration - t) * pxPerSec < LABEL_GAP || fmt(t) === fmt(duration)) continue;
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
        // Hover: darker fill, a soft brand halo and a slight lift; press: a slight dip.
        "grid size-10 shrink-0 place-items-center rounded-full bg-brand text-brand-foreground transition-[background-color,box-shadow,transform] duration-150",
        "hover:bg-brand-hover hover:scale-105 hover:shadow-[0_0_0_5px_color-mix(in_oklab,var(--brand)_22%,transparent)] active:scale-95",
        "focus-visible:ring-[3px] focus-visible:ring-brand/40 focus-visible:outline-none",
        className,
      )}
    >
      {player.playing ? <Pause className="size-4 fill-current" /> : <Play className="ml-0.5 size-4 fill-current" />}
    </button>
  );
}

/** Self-contained player: waveform with the play button on its right. */
export function WaveformPlayer({ src, className }: { src: string; className?: string }) {
  const player = useAudioPlayer(src);
  return (
    <PlayerRow player={player} className={className}>
      <WaveView player={player} />
    </PlayerRow>
  );
}

/**
 * Wave with its play button on the right. The button is centred on the wave
 * itself, below the time band.
 */
export function PlayerRow({ player, className, children }: { player: AudioPlayer; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("flex min-w-0 items-stretch gap-3", className)}>
      <div className="flex min-w-0 flex-1">{children}</div>
      <div className="grid shrink-0 place-items-center" style={{ paddingTop: TIMELINE }}>
        <PlayButton player={player} />
      </div>
    </div>
  );
}

/* ─── Loading placeholder ────────────────────────────────────────────── */

/**
 * Speech-like height (percent of the box) for bar `i`. Deterministic, so the
 * server and browser render the same placeholder.
 */
function skeletonBar(i: number) {
  // Words (loud stretches with quiet gaps between) × per-bar variation.
  const phrase = Math.abs(Math.sin(i / 14)) ** 1.5 * (0.6 + 0.4 * Math.sin(i / 37 + 2));
  const detail = 0.45 + 0.55 * Math.abs(Math.sin(i * 2.3 + 2 * Math.sin(i / 2.1)));
  return Math.max(4, Math.round(phrase * detail * 95));
}

/**
 * Loading skeleton for audio: thin bars in the muted wave colour, same line
 * width and spacing as the real waveform, filling the full width of its box
 * (give it a height). The bar count follows the measured width.
 */
export function WaveSkeleton({ className, animated = true }: { className?: string; animated?: boolean }) {
  const [box, { width }] = useBoxSize<HTMLDivElement>();
  // Before the first measurement (and on the server) render a typical width.
  const count = Math.max(1, Math.floor(((width || 720) + PITCH - LINE) / PITCH));
  return (
    <div
      ref={box}
      aria-hidden
      className={cn("flex h-full w-full items-center justify-between overflow-hidden", animated && "animate-pulse", className)}
    >
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="shrink-0 bg-(--wave) opacity-50" style={{ width: LINE, height: `${skeletonBar(i)}%` }} />
      ))}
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
