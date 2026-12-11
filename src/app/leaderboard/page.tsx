import { Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { LeaderboardFilters } from "@/components/leaderboard-filters";
import { Badge } from "@/components/ui/badge";
import { actionClass } from "@/components/eval/buttons";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DOMAINS, domainLabel, isDomain, type DomainId } from "@/lib/domains";
import { inferenceMode } from "@/lib/inference";
import { getLanguage, LANGUAGES } from "@/lib/languages";
import { arenaLanguages } from "@/lib/support";
import { isTask, TASK_META, TASKS, type Task } from "@/lib/models";
import { computeLeaderboard, MIN_VOTES } from "@/lib/ratings";
import { readVotes } from "@/lib/store";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Leaderboard" };

const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : "—");
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
/** A valid language code from the URL, or "" (overall). */
const langParam = (v: string | string[] | undefined) => (getLanguage(one(v) ?? "") ? one(v)! : "");
const nameOf = (code: string) => getLanguage(code)?.name ?? code;

export default async function LeaderboardPage({ searchParams }: PageProps<"/leaderboard">) {
  const params = await searchParams;
  const task: Task = isTask(params.task) ? params.task : "translation";
  const domain: DomainId | "all" = isDomain(params.domain) ? params.domain : "all";
  const demo = inferenceMode() === "demo";

  // Language filter: direction for translation (either side may be "any"), one language otherwise.
  const from = task === "translation" ? langParam(params.from) : "";
  const to = task === "translation" ? langParam(params.to) : "";
  const lang = task === "translation" ? "" : langParam(params.lang);

  const votes = (await readVotes(demo)).filter((v) =>
    task === "translation"
      ? (!from || v.meta.source === from) && (!to || v.meta.target === to)
      : !lang || v.meta.language === lang,
  );
  const rows = computeLeaderboard(task, domain, votes);
  const total = votes.filter((v) => v.task === task && (domain === "all" || v.domain === domain)).length;

  const languageQuery: Record<string, string> = Object.fromEntries(
    Object.entries({ from, to, lang }).filter(([, v]) => v),
  );
  const query = (t: Task, d: DomainId | "all") => ({
    task: t,
    ...(d === "all" ? {} : { domain: d }),
    ...(t === task ? languageQuery : {}), // a task switch resets the language filter
  });
  const href = (t: Task, d: DomainId | "all") => `/leaderboard?${new URLSearchParams(query(t, d))}`;

  // Language filter: same picker as the eval pages; "" means any / overall.
  const filterLanguages = task === "translation" ? LANGUAGES : arenaLanguages(task);
  const sides =
    task === "translation"
      ? [
          { key: "from" as const, label: "From", any: "Any language", value: from },
          { key: "to" as const, label: "To", any: "Any language", value: to },
        ]
      : [{ key: "lang" as const, label: "Language", any: "Overall", value: lang }];
  const scope =
    task === "translation"
      ? from || to
        ? `${from ? nameOf(from) : "Any"} → ${to ? nameOf(to) : "Any"}`
        : "Overall"
      : lang
        ? nameOf(lang)
        : "Overall";
  // Rows are sorted with ranked models first, so position = index for non-provisional rows.

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-muted-foreground font-mono text-xs tracking-wider uppercase">Leaderboard</p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {TASK_META[task].label}
            <span className="text-muted-foreground">
              {" "}
              · {scope} · {domain === "all" ? "All domains" : domainLabel(domain)}
            </span>
          </h1>
          <p className="text-muted-foreground">
            {total.toLocaleString()} {total === 1 ? "vote" : "votes"} from blind rankings.
          </p>
        </div>
        <Link href={TASK_META[task].href} className={actionClass}>
          Evaluate {TASK_META[task].short}
        </Link>
      </header>

      <div className="space-y-3">
        <div className="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <nav aria-label="Task" className="bg-muted inline-flex rounded-lg p-1">
            {TASKS.map((t) => (
              <Link
                key={t}
                href={href(t, domain)}
                aria-current={t === task ? "page" : undefined}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors",
                  t === task
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span className="sm:hidden">{TASK_META[t].short}</span>
                <span className="hidden sm:inline">{TASK_META[t].label}</span>
              </Link>
            ))}
          </nav>
          <LeaderboardFilters key={task} languages={filterLanguages} sides={sides} query={query(task, domain)} />
        </div>
        <nav aria-label="Domain" className="flex flex-wrap gap-2.5">
          {(["all", ...DOMAINS.map((d) => d.id)] as const).map((d) => (
            <Link
              key={d}
              href={href(task, d)}
              aria-current={d === domain ? "page" : undefined}
              className={cn(
                "flex h-8 items-center rounded-md px-2.5 font-mono text-[13px] shadow-[0_1px_2px_rgb(0_0_0/0.12)] transition-colors",
                d === domain ? "bg-foreground text-background" : "bg-muted text-foreground/80 hover:bg-muted/70",
              )}
            >
              {d === "all" ? "All" : domainLabel(d)}
            </Link>
          ))}
        </nav>
      </div>

      <div className="overflow-x-auto rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="w-10 pl-4 sm:w-14">#</TableHead>
              <TableHead>Model</TableHead>
              <TableHead className="text-right">Rating</TableHead>
              <TableHead className="text-right">Avg score</TableHead>
              <TableHead className="hidden text-right sm:table-cell">Win rate</TableHead>
              <TableHead className="hidden text-right md:table-cell">Ranked 1st</TableHead>
              <TableHead className="hidden text-right sm:table-cell">Votes</TableHead>
              <TableHead className="hidden pr-4 lg:table-cell">License</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, index) => {
              return (
                <TableRow key={row.model.id} className={cn(row.provisional && "text-muted-foreground")}>
                  <TableCell className="pl-4 font-mono tabular-nums">{row.provisional ? "—" : index + 1}</TableCell>
                  <TableCell>
                    <a
                      href={row.model.url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium hover:underline underline-offset-4"
                    >
                      {row.model.name}
                    </a>
                    {row.model.params && (
                      <span className="text-muted-foreground ml-1.5 text-sm">{row.model.params}</span>
                    )}
                    <div className="text-muted-foreground text-xs">{row.model.org}</div>
                  </TableCell>
                  <TableCell className="text-right font-mono font-medium tabular-nums">
                    {row.provisional ? (
                      <Badge variant="outline" className="font-sans font-normal">
                        Provisional
                      </Badge>
                    ) : (
                      row.rating
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {row.avgScore === null ? (
                      "—"
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        {row.avgScore.toFixed(1)}
                        <Star className="fill-foreground/70 text-foreground/70 size-3.5" />
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="hidden text-right font-mono tabular-nums sm:table-cell">
                    {pct(row.wins, row.comparisons)}
                  </TableCell>
                  <TableCell className="hidden text-right font-mono tabular-nums md:table-cell">
                    {pct(row.firstPlace, row.votes)}
                  </TableCell>
                  <TableCell className="hidden text-right font-mono tabular-nums sm:table-cell">{row.votes}</TableCell>
                  <TableCell className="text-muted-foreground hidden pr-4 text-sm lg:table-cell">
                    {row.model.license}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <p className="text-muted-foreground max-w-3xl text-sm">
        Each ranking counts as pairwise results between its outputs (2 outputs: one result; 3 outputs: 1st beats 2nd and
        3rd, 2nd beats 3rd), scored with Elo (start 1000, K=16). Models with fewer than {MIN_VOTES} votes in this view
        are provisional and unranked. Win rate is the share of pairwise comparisons won.
      </p>
    </div>
  );
}
