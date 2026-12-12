import { Database, EyeOff, Languages, Lock, Mic, ShieldCheck, Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { STATIC } from "@/lib/static";
import { actionClass } from "@/components/eval/buttons";
import { APP_NAME, APP_NAME_MEANING } from "@/constants/app";
import { DOMAINS } from "@/constants/domains";
import { languagesFor } from "@/constants/languages";
import { modelsForTask } from "@/lib/models";
import { DEFAULT_SERVICE, SERVICE_LIST, SERVICES } from "@/constants/services";

export const metadata: Metadata = {
  title: "About",
  description:
    `${APP_NAME} is a human-evaluated leaderboard, evaluation benchmark and private benchmarking service for African-language MT, ASR and TTS.`,
};

export default async function AboutPage() {
  if (!STATIC) await connection(); // the static GitHub Pages build is prerendered

  // Live coverage from the language list (src/constants/languages.ts).
  const mt = languagesFor("mt");
  const bridges = mt.filter((l) => l.bridge).map((l) => l.name.replace(/ \(.*\)$/, ""));
  const coverage = SERVICE_LIST.map((service) => {
    const african = languagesFor(service.id).filter((l) => !l.bridge).length;
    const withBridges = service.id === "mt" && bridges.length > 0;
    return {
      service,
      languages: african,
      note: withBridges
        ? `African languages, to and from ${bridges.length > 1 ? `${bridges.slice(0, -1).join(", ")} and ` : ""}${bridges.at(-1)}`
        : "African languages",
    };
  });

  return (
    <div className="mx-auto max-w-5xl space-y-16 pb-10">
      {/* Intro */}
      <section className="max-w-3xl space-y-5 pt-2">
        <p className="text-muted-foreground font-mono text-xs tracking-wider uppercase">About</p>
        <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-[42px]">
          Measuring how well AI works for African languages, judged by the people who speak them.
        </h1>
        <p className="text-muted-foreground text-lg leading-relaxed">
          {APP_NAME} is a leaderboard for machine translation, speech recognition and speech synthesis in African
          languages. It is also an evaluation benchmark built from human judgements, and a private benchmarking service
          that keeps test data out of training sets.
        </p>
        <p className="text-muted-foreground border-l-2 border-(--surface-border) pl-4 text-[15px] leading-relaxed italic">
          {APP_NAME_MEANING}
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link href={SERVICES[DEFAULT_SERVICE].href} className={actionClass}>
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
          Models compete in blind rounds, open-source or not. People rank and score their outputs without knowing which model produced
          them, and the results feed per-domain and per-language rankings.
        </Pillar>
        <Pillar icon={Database} title="Evaluation benchmark">
          Every round leaves behind a graded example: the input, the anonymous outputs, their ranking, 1–5 scores and the
          domain. Together they form a benchmark grounded in native-speaker judgement.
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
          {coverage.map(({ service, languages, note }) => {
            const Icon = service.icon;
            return (
              <Link
                key={service.id}
                href={service.href}
                className="group rounded-lg border border-(--surface-border) bg-(--surface) p-5 transition-shadow hover:shadow-md"
              >
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Icon className="size-4 opacity-70" />
                  {service.name}
                  <span className="text-muted-foreground font-mono text-xs">{service.short}</span>
                </div>
                <p className="mt-4 text-4xl font-semibold tracking-tight tabular-nums">{languages}</p>
                <p className="text-muted-foreground text-sm">{note}</p>
                <p className="text-muted-foreground mt-3 text-sm">
                  {modelsForTask(service.task).length} models ·{" "}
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
            Outputs appear as Model A, B and C. Rank them, give each a 1–5 score, and pick the domain.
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
          <Principle icon={Trophy} title="Any model people use">
            We evaluate the models people actually use for African languages, open-source or not. Every model is judged
            on its outputs alone.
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
