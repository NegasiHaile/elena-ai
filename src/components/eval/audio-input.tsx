"use client";

import { Mic, Square, Upload, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { InputPane } from "./source-text";
import { cn } from "@/lib/utils";
import { LiveWave, WaveformPlayer, WaveSkeleton } from "./waveform";

const MAX_SECONDS = 30;
const MAX_BYTES = 10 * 1024 * 1024;

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

type Props = {
  value: File | null;
  onChange: (file: File | null) => void;
  disabled?: boolean;
  /** Input is being fetched (e.g. a built-in sample). */
  loading?: boolean;
  /** Shown under the player, e.g. the script of a sample clip. */
  action: React.ReactNode;
};

/** Audio input in the shared input box: record (with live waveform), upload or drop a file. */
export function AudioInput({ value, onChange, disabled, loading, action }: Props) {
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null); // set while recording
  const [elapsed, setElapsed] = useState(0);
  const [dragging, setDragging] = useState(false);
  const recording = analyser !== null;
  const stopRef = useRef<() => void>(() => {});
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => () => stopRef.current(), []); // release the mic on unmount

  async function record() {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return toast.error("Microphone access was denied.");
    }
    const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      const type = (rec.mimeType || "audio/webm").split(";")[0];
      onChange(new File(chunks, `recording.${type.includes("mp4") ? "m4a" : "webm"}`, { type }));
    };

    // Analyser feeding the live waveform.
    const ctx = new AudioContext();
    const node = ctx.createAnalyser();
    node.fftSize = 2048;
    ctx.createMediaStreamSource(stream).connect(node);

    const started = Date.now();
    const timer = setInterval(() => {
      const seconds = Math.floor((Date.now() - started) / 1000);
      setElapsed(seconds);
      if (seconds >= MAX_SECONDS) stopRef.current();
    }, 200);

    stopRef.current = () => {
      clearInterval(timer);
      if (rec.state === "recording") rec.stop();
      stream.getTracks().forEach((t) => t.stop());
      void ctx.close();
      stopRef.current = () => {};
      setAnalyser(null);
    };

    rec.start();
    setElapsed(0);
    setAnalyser(node);
  }

  function accept(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("audio/")) return toast.error("Choose an audio file.");
    if (file.size > MAX_BYTES) return toast.error("Audio must be smaller than 10 MB.");
    onChange(file);
  }

  const meta = recording
    ? `${clock(elapsed)} / ${clock(MAX_SECONDS)}`
    : loading
      ? "Loading sample…"
      : null; // the choice tiles state the limits; a loaded clip's player shows its length

  return (
    <InputPane meta={meta} action={action} onClear={value && !recording && !disabled ? () => onChange(null) : undefined}>
      <div
        // Extra top room when a clip is shown, so the clear ✕ doesn't cover the wave's end-time label.
        className={cn("flex flex-1 flex-col items-center justify-center gap-5 px-6 py-8", value && !recording && !loading && "pt-13")}
        onDragOver={(e) => {
          e.preventDefault();
          if (!recording && !disabled && !value) setDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!recording && !disabled) accept(e.dataTransfer.files[0]);
        }}
      >
        {recording ? (
          <>
            <div className="flex items-center gap-2 text-sm font-medium">
              <span className="relative flex size-2.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-red-500 opacity-60" />
                <span className="relative inline-flex size-2.5 rounded-full bg-red-500" />
              </span>
              Recording
            </div>
            {analyser && <LiveWave analyser={analyser} className="w-full" />}
            <button
              type="button"
              onClick={() => stopRef.current()}
              aria-label="Stop recording"
              title="Stop recording"
              className="grid size-14 place-items-center rounded-full bg-red-500 text-white shadow-[0_0_0_6px] shadow-red-500/15 transition hover:scale-105 hover:bg-red-600 focus-visible:ring-[3px] focus-visible:ring-red-500/40 focus-visible:outline-none active:scale-95"
            >
              <Square className="size-5 fill-current" />
            </button>
          </>
        ) : loading ? (
          <WavePlaceholder />
        ) : value ? (
          <FilePlayer key={`${value.name}-${value.size}-${value.lastModified}`} file={value} />
        ) : (
          <>
            <div className="grid w-full max-w-lg grid-cols-1 gap-3 sm:grid-cols-2">
              <ChoiceTile icon={Mic} title="Record" hint={`Speak for up to ${MAX_SECONDS}s`} onClick={record} disabled={disabled} primary />
              <ChoiceTile
                icon={Upload}
                title={dragging ? "Drop to upload" : "Upload"}
                hint="Choose or drop a file, up to 10 MB"
                onClick={() => fileInput.current?.click()}
                disabled={disabled}
                active={dragging}
              />
            </div>
            <input
              ref={fileInput}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => {
                accept(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </>
        )}
      </div>
    </InputPane>
  );
}

/** A large choice for how to give audio: icon in a circle, title and a short hint. */
function ChoiceTile({
  icon: Icon,
  title,
  hint,
  onClick,
  disabled,
  primary = false,
  active = false,
}: {
  icon: LucideIcon;
  title: string;
  hint: string;
  onClick: () => void;
  disabled?: boolean;
  /** The main choice: its icon circle is filled with the brand colour. */
  primary?: boolean;
  /** Highlighted, e.g. while a file is dragged over the pane. */
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "group flex items-center gap-4 rounded-xl border border-(--surface-border) px-4 py-4 text-left transition-colors outline-none sm:flex-col sm:gap-3 sm:px-5 sm:py-6 sm:text-center",
        "hover:border-brand/60 hover:bg-brand-soft/60 focus-visible:ring-[3px] focus-visible:ring-brand/40 disabled:pointer-events-none disabled:opacity-45",
        !primary && "border-dashed",
        active && "border-brand bg-brand-soft/60",
      )}
    >
      <span
        className={cn(
          "grid size-12 shrink-0 place-items-center rounded-full transition group-hover:scale-105 group-active:scale-95 sm:size-14",
          primary
            ? "bg-brand text-brand-foreground shadow-[0_0_0_6px] shadow-brand/15 group-hover:bg-brand-hover"
            : "bg-brand-soft text-brand group-hover:bg-brand group-hover:text-brand-foreground",
          active && "bg-brand text-brand-foreground",
        )}
      >
        <Icon className="size-5 sm:size-6" />
      </span>
      <span className="min-w-0">
        <span className="block text-[15px] font-semibold">{title}</span>
        <span className="text-muted-foreground block text-sm">{hint}</span>
      </span>
    </button>
  );
}

/** Plays a local File through the waveform player. */
function FilePlayer({ file }: { file: File }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    const reader = new FileReader();
    let live = true;
    reader.onload = () => live && setSrc(reader.result as string);
    reader.readAsDataURL(file);
    return () => {
      live = false;
      reader.abort();
    };
  }, [file]);
  return src ? (
    <WaveformPlayer src={src} className="w-full" />
  ) : (
    <WavePlaceholder />
  );
}

/** Same footprint as the player's wave (time band + wave) while a sample loads. */
function WavePlaceholder() {
  return (
    <div className="h-[150px] w-full pt-[18px]">
      <WaveSkeleton />
    </div>
  );
}
