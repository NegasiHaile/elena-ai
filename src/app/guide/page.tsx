import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { APP_NAME } from "@/constants/app";
import { DOMAINS } from "@/constants/domains";
import { MAX_WORDS } from "@/constants/limits";
import { asset } from "@/lib/static";

export const metadata: Metadata = {
  title: "Guide",
  description: `How to evaluate one translation round on ${APP_NAME}, step by step with screenshots.`,
};

type Step = {
  title: string;
  image: string;
  alt: string;
  body: React.ReactNode;
};

/** One MT round, in the order of the screenshots in public/guide (also used by docs/guide/mt-evaluation.md). */
const STEPS: Step[] = [
  {
    title: "Choose the languages",
    image: "mt-1-languages.webp",
    alt: "The language bar, with English on the left and Tigrinya on the right",
    body: (
      <>
        <p>
          At the top of the page, the left side is the language of the text (<b>from</b>) and the right side is the
          language to translate it into (<b>to</b>).
        </p>
        <ul>
          <li>Click a language name to choose it, or open the arrow next to the names to search the full list.</li>
          <li>The ⇆ button in the middle swaps the two sides.</li>
        </ul>
        <p>Pick a target language that you speak well: you will be judging translations into it.</p>
      </>
    ),
  },
  {
    title: "Check the text",
    image: "mt-2-text.webp",
    alt: "The Data menu set to Health sample data, and the text box with the English text",
    body: (
      <>
        <p>
          The <b>Data</b> menu on the right says where the text comes from:
        </p>
        <ul>
          <li>
            <b>A sample dataset</b> (here, <i>Health sample data</i>): ready-made texts. The first one loads for you.
          </li>
          <li>
            <b>Custom text</b>: type or paste your own text into the box, up to {MAX_WORDS.translation} words.
          </li>
        </ul>
        <p>Read the text in the box before you go on, so you know what the translations should say.</p>
      </>
    ),
  },
  {
    title: "Translate",
    image: "mt-3-translate.webp",
    alt: "After clicking Translate: three translations, labelled Model A, Model B and Model C",
    body: (
      <>
        <p>
          Click <b>Translate</b>. After a moment, two translations appear, labelled <b>Model A</b> and{" "}
          <b>Model B</b>. Sample texts can show more, as in the example. The labels are anonymous; the real model names are hidden until you submit.
        </p>
        <p>Read each translation carefully and compare it with the original text. Things to look for:</p>
        <ul>
          <li>
            <b>Meaning:</b> does it say the same thing as the original, with nothing missing, added or changed?
          </li>
          <li>
            <b>Fluency:</b> does it read naturally to a native speaker?
          </li>
          <li>
            <b>Terms:</b> are names, numbers, doses and technical words right?
          </li>
        </ul>
      </>
    ),
  },
  {
    title: "Put the translations in order",
    image: "mt-4-order.webp",
    alt: "The up and down arrows on each card; Model B has been moved to the top",
    body: (
      <p>
        Use the <b>↑</b> and <b>↓</b> arrows on each card to put the translations in order, <b>best at the top</b>. In
        the example, Model B was the best, so it was moved up to first place. With your own text
        there are no arrows and no stars: just click <b>Translation A is better</b> or <b>Translation B is better</b>, then
        go to step 6. After you submit you can copy the translation you chose, and only that one, so choose the one you would
        really use.
      </p>
    ),
  },
  {
    title: "Score each translation",
    image: "mt-5-score.webp",
    alt: "Stars given: Model B 5, Model A 4, Model C 2",
    body: (
      <>
        <p>
          Give every translation a score from <b>1 to 5 stars</b> by clicking a star:
        </p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
          {[
            ["★★★★★", "Perfect, or nearly: correct and natural"],
            ["★★★★", "Good: small slips that don't change the meaning"],
            ["★★★", "Understandable, but with clear mistakes"],
            ["★★", "Hard to follow, or part of the meaning is wrong"],
            ["★", "Wrong or unusable"],
          ].map(([stars, meaning]) => (
            <div key={stars} className="contents">
              <dt className="text-amber-500">{stars}</dt>
              <dd>{meaning}</dd>
            </div>
          ))}
        </dl>
        <p>
          Every translation needs a score before you can submit. The scores also decide the final ranking: a translation
          with more stars is ranked above one with fewer, whatever their order on screen. The order you set with the
          arrows breaks ties between translations with the same score.
        </p>
      </>
    ),
  },
  {
    title: "Pick the domain",
    image: "mt-6-domain.webp",
    alt: "The domain bar with Health selected",
    body: (
      <p>
        Choose the topic the text is about: {DOMAINS.map((d) => d.label).join(", ")}. Sample texts come with their
        domain already selected (here, <i>Health</i>); change it if it doesn&apos;t fit. Anything that isn&apos;t one of
        the named topics belongs in <b>General</b>.
      </p>
    ),
  },
  {
    title: "Submit",
    image: "mt-7-submit.webp",
    alt: "The Submit button, ready to click",
    body: (
      <p>
        When every translation is in order and scored and the domain is set, click <b>Submit</b>. Each round takes one
        submission, so check your answers first.
      </p>
    ),
  },
  {
    title: "See the results",
    image: "mt-8-reveal.webp",
    alt: "After submitting: model names revealed, with #1, #2 and #3 next to the stars",
    body: (
      <>
        <p>Your evaluation is recorded and the page shows:</p>
        <ul>
          <li>
            <b>The model names</b> next to each label (for example, <i>Model B · MADLAD-400 MT 3B</i>).
          </li>
          <li>
            <b>#1, #2, #3</b>, if you put them in order: the final ranking. The best translation is highlighted.
          </li>
          <li>
            The message <i>“Thanks — your evaluation was recorded.”</i>
          </li>
        </ul>
      </>
    ),
  },
  {
    title: "Go on to the next text",
    image: "mt-9-next.webp",
    alt: "Prev and Next to move between sample texts, and Next prompt to start the next round",
    body: (
      <ul>
        <li>
          Click <b>Next prompt</b> to load the next sample text and start a new round.
        </li>
        <li>
          Use <b>Prev</b> and <b>Next</b> to move between the sample texts yourself (the counter shows where you are, for
          example <i>1/17</i>).
        </li>
        <li>
          With custom text, or on the last sample, the button says <b>New round</b>: it clears the results so you can
          change the text and click <b>Translate</b> again.
        </li>
      </ul>
    ),
  },
];

export default function GuidePage() {
  return (
    <div className="mx-auto max-w-5xl space-y-12 pb-10">
      <header className="space-y-3">
        <p className="text-muted-foreground text-sm font-medium">Guide · Machine translation</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">How to evaluate one translation round</h1>
        <p className="text-muted-foreground max-w-3xl text-[15px] leading-relaxed sm:text-base">
          In a round you compare two or more anonymous translations of the same text and choose the better one or, for
          sample texts, put them in order from best to worst and give each a score. You only see which AI models wrote them after you submit, so your judgement
          isn&apos;t swayed by their names. A round takes a few minutes; you need to read the source language and be
          fluent in the target language.
        </p>
        <Link
          href="/mt"
          className="bg-foreground text-background inline-flex h-9 items-center gap-1.5 rounded-md px-3.5 text-sm font-semibold sm:h-10 sm:px-4 transition-opacity hover:opacity-90"
        >
          Start evaluating <ArrowUpRight className="size-4" />
        </Link>
      </header>

      <ol className="space-y-14">
        {STEPS.map((step, i) => (
          <li key={step.image} className="grid gap-5 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-8">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="bg-brand text-brand-foreground grid size-7 shrink-0 place-items-center rounded-md font-mono text-[13px] font-semibold sm:size-8 sm:text-sm">
                  {i + 1}
                </span>
                <h2 className="text-lg font-semibold tracking-tight sm:text-xl">{step.title}</h2>
              </div>
              <div className="text-muted-foreground space-y-3 text-sm leading-relaxed sm:text-[15px] [&_b]:text-foreground [&_b]:font-semibold [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
                {step.body}
              </div>
            </div>
            <a
              href={asset(`/guide/${step.image}`)}
              target="_blank"
              rel="noreferrer"
              title="Open the full-size screenshot"
              className="block self-start overflow-hidden rounded-lg border border-(--surface-border) shadow-sm transition-shadow hover:shadow-md"
            >
              <Image
                src={asset(`/guide/${step.image}`)}
                alt={step.alt}
                width={1280}
                height={860}
                unoptimized
                // The first screenshot is on screen when the page opens; the rest load as you scroll.
                loading={i === 0 ? "eager" : "lazy"}
                className="h-auto w-full"
              />
            </a>
          </li>
        ))}
      </ol>

      <section className="space-y-3 rounded-lg border border-(--surface-border) bg-(--surface) p-4 sm:p-5 md:p-6">
        <h2 className="text-base font-semibold tracking-tight sm:text-lg">Good to know</h2>
        <ul className="text-muted-foreground list-disc space-y-2 pl-5 text-sm leading-relaxed sm:text-[15px] [&_b]:text-foreground [&_b]:font-semibold">
          <li>
            <b>One translation only:</b> if just one model supports your language pair, you see a single translation.
            Give it a score, pick the domain and submit; there is nothing to put in order.
          </li>
          <li>
            <b>Too long:</b> if your custom text is over {MAX_WORDS.translation} words, the box tells you how many words
            to remove before you can translate.
          </li>
          <li>
            <b>Your votes build the{" "}
            <Link href="/leaderboard" className="text-brand hover:underline">
              leaderboard
            </Link>
            </b>
            , which ranks the models for each language and domain.
          </li>
        </ul>
      </section>
    </div>
  );
}
