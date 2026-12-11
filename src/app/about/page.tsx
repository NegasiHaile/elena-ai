import { Database, EyeOff, Languages, Lock, Mic, ShieldCheck, Trophy, Volume2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { actionClass } from "@/components/eval/buttons";
import { DOMAINS } from "@/lib/domains";
import { AFRICAN_LANGUAGES, LANGUAGES } from "@/lib/languages";
import { modelsForTask, TASK_META, type Task } from "@/lib/models";
import { arenaLanguages } from "@/lib/support";

export const metadata: Metadata = {
  title: "About",
  description:
    "Quanqua Board is a human-evaluated leaderboard, evaluation benchmark and private benchmarking service for African-language MT, ASR and TTS.",
};

const TASK_ICON: Record<Task, typeof Mic> = { translation: Languages, asr: Mic, tts: Volume2 };

export default async function AboutPage() {
  await connection();

  // Live coverage from the model and language registry.
  const bridges = LANGUAGES.filter((l) => l.bridge).map((l) => l.name.replace(/ \(.*\)$/, ""));
  const coverage: { task: Task; languages: number; note: string }[] = [
    {
      task: "translation",
      languages: AFRICAN_LANGUAGES.length,
      note: `African languages, to and from ${bridges.slice(0, -1).join(", ")} and ${bridges.at(-1)}`,
    },
    { task: "asr", languages: arenaLanguages("asr").length, note: "African languages" },
    { task: "tts", languages: arenaLanguages("tts").length, note: "African languages" },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-16 pb-10">
      {/* Intro */}
      <section className="max-w-3xl space-y-5 pt-2">
        <p className="text-muted-foreground font-mono text-xs tracking-wider uppercase">About</p>
        <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-[42px]">
          Measuring how well AI works for African languages, judged by the people who speak them.
        </h1>
        <p className="text-muted-foreground text-lg leading-relaxed">
          Quanqua Board is a leaderboard for machine translation, speech recognition and speech synthesis in African
          languages. It is also an evaluation benchmark built from human judgements, and a private benchmarking service
          that keeps test data out of training sets.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link href="/mt" className={actionClass}>
            Start evaluating
          </Link>
          <Link
            href="/leaderboard"
            className="border-input hover:bg-muted inline-flex h-10 items-center gap-2 rounded-md border px-5 text-sm font-medium transition-colors"
          >
            <Trophy className="size-4" /> View leaderboard
          </Link>
        </div>
      </section>

      {/* Three things we are */}
      <section className="grid gap-4 md:grid-cols-3">
        <Pillar icon={Trophy} title="Leaderboard">
          Open models compete in blind rounds. People rank and score their outputs without knowing which model produced
          them, and the results feed per-domain and per-language rankings.
        </Pillar>
        <Pillar icon={Database} title="Evaluation benchmark">
          Every round leaves behind a graded example: the input, the anonymous outputs, their ranking, 1–5 scores, the
          domain and, often, a human reference. Together they form a benchmark grounded in native-speaker judgement.
        </Pillar>
        <Pillar icon={Lock} title="Private benchmarking">
          Held-out test sets are never published, so they cannot leak into training data. Models are scored on hidden
          prompts, and only the results are shared.
        </Pillar>
      </section>

      {/* Coverage */}
      <section className="space-y-5">
        <SectionHeading title="What we evaluate" lead="Three tasks, scored in the same blind way across domains." />
        <div className="grid gap-4 md:grid-cols-3">
          {coverage.map(({ task, languages, note }) => {
            const Icon = TASK_ICON[task];
            return (
              <Link
                key={task}
                href={TASK_META[task].href}
                className="group rounded-lg border border-(--surface-border) bg-(--surface) p-5 transition-shadow hover:shadow-md"
              >
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Icon className="size-4 opacity-70" />
                  {TASK_META[task].label}
                  <span className="text-muted-foreground font-mono text-xs">{TASK_META[task].short}</span>
                </div>
                <p className="mt-4 text-4xl font-semibold tracking-tight tabular-nums">{languages}</p>
                <p className="text-muted-foreground text-sm">{note}</p>
                <p className="text-muted-foreground mt-3 text-sm">
                  {modelsForTask(task).length} open models ·{" "}
                  <span className="text-brand group-hover:underline">Evaluate →</span>
                </p>
              </Link>
            );
          })}
        </div>
        <p className="text-muted-foreground text-sm">
          Domains: {DOMAINS.map((d) => d.label).join(", ")}.
        </p>
      </section>

      {/* How a round works */}
      <section className="space-y-5">
        <SectionHeading title="How the leaderboard works" lead="Blind, human and per domain." />
        <ol className="grid gap-4 md:grid-cols-3">
          <Step n={1} title="Enter or pick an input">
            Type text, record or upload audio, or use a built-in sample. Two or three models are chosen at random.
          </Step>
          <Step n={2} title="Judge blind">
            Outputs appear as Model A, B and C. Rank them, give each a 1–5 score, pick the domain and optionally add a
            reference.
          </Step>
          <Step n={3} title="Reveal and rank">
            On submit the model names are revealed and the vote updates Elo ratings and average scores. When only one
            model supports a language, it is scored without a ranking.
          </Step>
        </ol>
      </section>

      {/* Benchmark + private */}
      <section className="grid gap-4 md:grid-cols-2">
        <Panel icon={Database} title="An evaluation benchmark from real judgements">
          <ul className="space-y-2.5">
            <Bullet>Inputs, outputs, rankings and scores across {DOMAINS.length} domains and dozens of languages.</Bullet>
            <Bullet>Human references for translation and transcription, written by people who speak the language.</Bullet>
            <Bullet>Comparable over time: models are judged against each other on the same inputs.</Bullet>
          </ul>
        </Panel>
        <Panel icon={ShieldCheck} title="Private benchmarking, free of contamination">
          <ul className="space-y-2.5">
            <Bullet>
              Public test sets end up in web crawls and training data, which inflates scores. Our private sets stay
              unpublished.
            </Bullet>
            <Bullet>Model builders submit a model and receive scores, never the test items.</Bullet>
            <Bullet>Sets are refreshed regularly, so results reflect real ability, not memorisation.</Bullet>
          </ul>
        </Panel>
      </section>

      {/* Principles */}
      <section className="border-t pt-10">
        <div className="grid gap-8 md:grid-cols-3">
          <Principle icon={EyeOff} title="Blind by design">
            Model identities are sealed until the vote is in, so judgements are about quality, not brand.
          </Principle>
          <Principle icon={Languages} title="African languages first">
            The arena covers African languages only. English, French and Chinese appear only as the other side of a
            translation.
          </Principle>
          <Principle icon={Trophy} title="Open models">
            We start with open-source models so anyone can reproduce, inspect and improve on the results.
          </Principle>
        </div>
      </section>
    </div>
  );
}

function SectionHeading({ title, lead }: { title: string; lead: string }) {
  return (
    <div className="space-y-1">
      <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
      <p className="text-muted-foreground">{lead}</p>
    </div>
  );
}

function Pillar({ icon: Icon, title, children }: { icon: typeof Mic; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-(--surface-border) bg-(--surface) p-5">
      <div className="flex items-center gap-3">
        <span className="bg-muted text-foreground/80 grid size-9 shrink-0 place-items-center rounded-md">
          <Icon className="size-[18px]" />
        </span>
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      </div>
      <p className="text-muted-foreground mt-3 text-[15px] leading-relaxed">{children}</p>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="space-y-2">
      <span className="text-muted-foreground font-mono text-xs">0{n}</span>
      <h3 className="font-semibold">{title}</h3>
      <p className="text-muted-foreground text-[15px] leading-relaxed">{children}</p>
    </li>
  );
}

function Panel({ icon: Icon, title, children }: { icon: typeof Mic; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border p-6">
      <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
        <Icon className="text-foreground/70 size-5" />
        {title}
      </h2>
      <div className="text-muted-foreground mt-4 text-[15px] leading-relaxed">{children}</div>
    </div>
  );
}

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <span className="bg-foreground/40 mt-2.5 size-1.5 shrink-0 rounded-full" />
      <span>{children}</span>
    </li>
  );
}

function Principle({ icon: Icon, title, children }: { icon: typeof Mic; title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <h3 className="flex items-center gap-2 font-semibold">
        <Icon className="size-4 opacity-70" />
        {title}
      </h3>
      <p className="text-muted-foreground text-[15px] leading-relaxed">{children}</p>
    </div>
  );
}
