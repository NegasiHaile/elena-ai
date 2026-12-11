"use client";

import { Mic, Square, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { OutlineButton } from "./buttons";
import { InputPane } from "./source-text";
import { cn } from "@/lib/utils";
import { LiveWave, WaveformPlayer } from "./waveform";

const MAX_SECONDS = 30;
const MAX_BYTES = 10 * 1024 * 1024;

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const size = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

type Props = {
  value: File | null;
  onChange: (file: File | null) => void;
  disabled?: boolean;
  /** Input is being fetched (e.g. a built-in sample). */
  loading?: boolean;
  /** Shown under the player, e.g. the script of a sample clip. */
  caption?: React.ReactNode;
  action: React.ReactNode;
};

/** Audio input in the shared input box: record (with live waveform), upload or drop a file. */
export function AudioInput({ value, onChange, disabled, loading, caption, action }: Props) {
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null); // set while recording
  const [elapsed, setElapsed] = useState(0);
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
      : value
        ? `${value.name} · ${size(value.size)}`
        : `Up to ${MAX_SECONDS}s · 10 MB`;

  return (
    <InputPane meta={meta} action={action} onClear={value && !recording && !disabled ? () => onChange(null) : undefined}>
      <div
        // Extra top room when a clip is shown, so the clear ✕ doesn't cover the wave's end-time label.
        className={cn("flex flex-1 flex-col items-center justify-center gap-5 px-6 py-8", value && !recording && !loading && "pt-13")}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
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
            <OutlineButton onClick={() => stopRef.current()}>
              <Square className="fill-current" /> Stop
            </OutlineButton>
          </>
        ) : loading ? (
          <WavePlaceholder />
        ) : value ? (
          <>
            <FilePlayer key={`${value.name}-${value.size}-${value.lastModified}`} file={value} />
            {caption && <p className="text-muted-foreground max-w-prose text-center text-sm leading-relaxed">{caption}</p>}
          </>
        ) : (
          <>
            <div className="flex flex-wrap justify-center gap-2">
              <OutlineButton onClick={record} disabled={disabled}>
                <Mic /> Record
              </OutlineButton>
              <OutlineButton onClick={() => fileInput.current?.click()} disabled={disabled}>
                <Upload /> Upload
              </OutlineButton>
            </div>
            <p className="text-muted-foreground text-sm">Speak naturally, or drop an audio file here.</p>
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

function WavePlaceholder() {
  return (
    <div className="relative h-[150px] w-full">
      <div className="absolute inset-x-0 top-1/2 h-px animate-pulse bg-(--wave)" />
    </div>
  );
}
