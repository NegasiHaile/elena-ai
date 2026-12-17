"use client";

import { Mic, Square, Upload, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { InputPane } from "./source-text";
import { MAX_AUDIO_BYTES, MAX_AUDIO_LENGTH, MAX_AUDIO_SECONDS, MAX_AUDIO_SIZE } from "@/constants/limits";
import { cn } from "@/lib/utils";
import { LiveWave, WaveformPlayer, WaveSlot } from "./waveform";

const clock = (s: number) =>
  `${Math.floor(s / 60)}:${String(Math.floor(s) % 60).padStart(2, "0")}`;
const LIMIT = clock(MAX_AUDIO_SECONDS); // "1:00"
/** File size as people read it: "312 KB", "1.4 MB". */
const fileSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** Length of an audio file in seconds, from its decoded audio (null if it can't be decoded). */
async function audioSeconds(file: File): Promise<number | null> {
  const ctx = new AudioContext();
  try {
    return (await ctx.decodeAudioData(await file.arrayBuffer())).duration;
  } catch {
    return null;
  } finally {
    void ctx.close();
  }
}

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
export function AudioInput({
  value,
  onChange,
  disabled,
  loading,
  action,
}: Props) {
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null); // set while recording
  const [elapsed, setElapsed] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [uploaded, setUploaded] = useState<File | null>(null); // the last uploaded file, to show its name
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
    const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find(
      (t) => MediaRecorder.isTypeSupported(t),
    );
    const rec = new MediaRecorder(
      stream,
      mime ? { mimeType: mime } : undefined,
    );
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      const type = (rec.mimeType || "audio/webm").split(";")[0];
      onChange(
        new File(chunks, `recording.${type.includes("mp4") ? "m4a" : "webm"}`, {
          type,
        }),
      );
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
      if (seconds >= MAX_AUDIO_SECONDS) stopRef.current(); // stops at the limit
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

  async function accept(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("audio/"))
      return toast.error("Choose an audio file.");
    if (file.size > MAX_AUDIO_BYTES)
      return toast.error(`Audio must be smaller than ${MAX_AUDIO_SIZE}.`);
    const seconds = await audioSeconds(file);
    if (seconds === null)
      return toast.error("This audio file can't be read. Try another format.");
    if (seconds > MAX_AUDIO_SECONDS + 0.5)
      return toast.error(
        `Audio must be ${LIMIT} or shorter; this file is ${clock(seconds)}.`,
      );
    setUploaded(file);
    onChange(file);
  }

  // Bottom bar: the recording clock, the loading note, or an uploaded file's size | name (the name is cut
  // to the space left by the button, in full on hover). The choice halves state the limits; the player shows the clip's length.
  const meta = recording ? (
    `${clock(elapsed)} / ${LIMIT}`
  ) : loading ? (
    "Loading sample…"
  ) : value && value === uploaded ? (
    <span className="flex min-w-0 items-center gap-2">
      <span className="shrink-0">{fileSize(value.size)}</span>
      <span aria-hidden className="bg-border h-3.5 w-px shrink-0" />
      <span className="truncate" title={value.name}>
        {value.name}
      </span>
    </span>
  ) : null;

  return (
    <InputPane
      meta={meta}
      action={action}
      onClear={
        value && !recording && !disabled ? () => onChange(null) : undefined
      }
    >
      <div
        // Extra top room when a clip is shown (or loading, so it doesn't shift), so the clear ✕ doesn't cover the wave's end-time label.
        className={cn(
          "flex flex-1 flex-col items-center justify-center gap-4 px-4 py-6 sm:gap-5 sm:px-6 sm:py-8",
          // Vertical layout: the box has a fixed height (see InputPane), so the audio pieces are more compact.
          (recording || value || loading) && "vertical:gap-2 vertical:py-3",
          (value || loading) && !recording && "pt-13 sm:pt-13 vertical:pt-11",
          // The record / upload choice fills the box: two halves split by a line.
          !recording && !loading && !value && "items-stretch p-0",
        )}
        onDragOver={(e) => {
          e.preventDefault();
          if (!recording && !disabled && !value) setDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null))
            setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!recording && !disabled) void accept(e.dataTransfer.files[0]);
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
            {analyser && <LiveWave analyser={analyser} className="w-full vertical:h-[44px]" />}
            <button
              type="button"
              onClick={() => stopRef.current()}
              aria-label="Stop recording"
              title="Stop recording"
              className="grid size-14 place-items-center rounded-full bg-red-500 vertical:size-11 text-white shadow-[0_0_0_6px] shadow-red-500/15 transition hover:scale-105 hover:bg-red-600 focus-visible:ring-[3px] focus-visible:ring-red-500/40 focus-visible:outline-none active:scale-95"
            >
              <Square className="size-5 fill-current" />
            </button>
          </>
        ) : loading ? (
          <WavePlaceholder />
        ) : value ? (
          <WaveformPlayer
            key={`${value.name}-${value.size}-${value.lastModified}`}
            src={value}
            className="w-full"
            waveClassName="vertical:h-[88px]"
          />
        ) : (
          <>
            {/* Two halves: the whole left side records, the whole right side uploads (or takes a dropped file). */}
            <div className="grid flex-1 grid-cols-2 divide-x divide-(--surface-border)">
              <ChoiceHalf
                icon={Mic}
                title="Record"
                hint={`Up to ${MAX_AUDIO_LENGTH}`}
                onClick={record}
                disabled={disabled}
                primary
              />
              <ChoiceHalf
                icon={Upload}
                title={dragging ? "Drop to upload" : "Upload"}
                hint={`File up to ${MAX_AUDIO_SIZE}`}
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
                void accept(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </>
        )}
      </div>
    </InputPane>
  );
}

/** One half of the empty input box (record or upload): the whole half is the button. */
function ChoiceHalf({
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
  /** Highlighted, e.g. while a file is dragged over the box. */
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "group flex flex-col items-center justify-center gap-3 px-3 py-6 text-center sm:py-8 vertical:py-4 transition-colors outline-none",
        "hover:bg-brand-soft/50 focus-visible:bg-brand-soft/50 focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-45",
        active && "bg-brand-soft/60",
      )}
    >
      <span
        className={cn(
          "grid size-12 shrink-0 place-items-center rounded-full transition group-hover:scale-105 group-active:scale-95 sm:size-14 vertical:sm:size-12",
          primary
            ? "bg-brand text-brand-foreground shadow-[0_0_0_6px] shadow-brand/15 group-hover:bg-brand-hover"
            : "bg-brand-soft text-brand group-hover:bg-brand group-hover:text-brand-foreground",
          active && "bg-brand text-brand-foreground",
        )}
      >
        <Icon className="size-5 sm:size-6" />
      </span>
      <span>
        <span className="block text-sm font-semibold sm:text-[15px]">{title}</span>
        <span className="text-muted-foreground block text-sm">{hint}</span>
      </span>
    </button>
  );
}

/** Same footprint as the player (time band, wave, play button) while a sample loads. */
function WavePlaceholder() {
  return <WaveSlot className="h-[150px] w-full vertical:h-[88px]" />;
}
