"use client";

import { Pause, Play } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useId, useRef, useState } from "react";
import WaveSurfer from "wavesurfer.js";
import HoverPlugin from "wavesurfer.js/plugins/hover";
import TimelinePlugin from "wavesurfer.js/plugins/timeline";
import { cn } from "@/lib/utils";

/*
 * Playback waveforms are rendered by wavesurfer.js (thin bars, brand-coloured
 * played part, timeline + hover plugins). The live recording view below is a
 * small custom canvas, since it draws a microphone stream, not a file.
 */

const LINE = 1; // live wave: line width…
const PITCH = 3; // …and spacing, matching wavesurfer's barWidth + barGap
const TIMELINE = 18; // px band for the time labels
const PLAY_EVENT = "qb:audio-play";

/** mm:ss, or mm:ss.s for sub-second steps. */
function fmt(t: number, fine = false) {
  if (!Number.isFinite(t)) t = 0;
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${String(m).padStart(2, "0")}:${fine ? s.toFixed(1).padStart(4, "0") : String(Math.floor(s)).padStart(2, "0")}`;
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
  // Callback refs (set by <WaveView>), kept in state so the instance is built once both exist.
  const [el, setContainer] = useState<HTMLDivElement | null>(null);
  const [timelineEl, setTimeline] = useState<HTMLDivElement | null>(null);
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
      cursorColor: "color-mix(in oklab, var(--playhead) 80%, transparent)",
      cursorWidth: 1,
      barWidth: LINE,
      barGap: PITCH - LINE,
      barMinHeight: 1,
      normalize: true,
      dragToSeek: true,
      plugins: [
        ...(timelineEl
          ? [
              TimelinePlugin.create({
                container: timelineEl,
                height: TIMELINE,
                formatTimeCallback: (t) => fmt(t, t % 1 !== 0),
                secondaryLabelOpacity: 0.6,
              }),
            ]
          : []),
        HoverPlugin.create({
          lineColor: "color-mix(in oklab, var(--playhead) 35%, transparent)",
          lineWidth: 1,
          labelColor: "var(--wave-label)",
          labelSize: 10,
          formatTimeCallback: (t) => fmt(t),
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
  }, [src, id, el, timelineEl]);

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

  return { setContainer, setTimeline, ready, failed, playing, time, duration, toggle, seek };
}

export type AudioPlayer = ReturnType<typeof useAudioPlayer>;

/* ─── Views ──────────────────────────────────────────────────────────── */

/** Waveform with time labels, playhead and hover line. Click / drag seeks, arrow keys step, Space plays. */
export function WaveView({ player, className }: { player: AudioPlayer; className?: string }) {
  const { ready, failed, time, duration } = player;
  const progress = duration ? Math.min(time / duration, 1) : 0;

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
        if (e.key === "ArrowRight") player.seek(progress + 0.05);
        if (e.key === "ArrowLeft") player.seek(progress - 0.05);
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
      <div ref={player.setTimeline} className="relative shrink-0 text-(--wave-label)" style={{ height: TIMELINE }} />
      <div className="relative min-h-0 flex-1">
        <div ref={player.setContainer} className={cn("absolute inset-0", !ready && "invisible")} />
        {!ready && (
          // Loading or undecodable: flat centre line.
          <div className={cn("absolute inset-x-0 top-1/2 h-px bg-(--wave)", !failed && "animate-pulse")} />
        )}
      </div>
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
