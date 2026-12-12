import { ChevronRight, LayoutGrid, Star } from "lucide-react";
import Link from "next/link";
import { LeaderboardFilters } from "@/components/leaderboard-filters";
import { TabLink } from "@/components/tab-link";
import { TabStrip } from "@/components/tab-strip";
import { Badge } from "@/components/ui/badge";
import { actionClass } from "@/components/eval/buttons";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DOMAINS, domainLabel, isDomain, type DomainId } from "@/constants/domains";
import { getLanguage, languagesFor } from "@/constants/languages";
import { DEFAULT_SERVICE, isTask, serviceForTask, SERVICE_LIST, SERVICES, type Task } from "@/constants/services";
import { computeLeaderboard, MIN_VOTES } from "@/lib/ratings";
import type { Vote } from "@/lib/store";
import { cn } from "@/lib/utils";

const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : "—");
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
/** A valid language code from the URL, or "" (overall). */
const langParam = (v: string | string[] | undefined) => (getLanguage(one(v) ?? "") ? one(v)! : "");
const nameOf = (code: string) => getLanguage(code)?.name ?? code;

/** Arrow between the parts of the heading: service › language › domain. */
const Crumb = () => <ChevronRight aria-hidden className="mx-0.5 inline size-[0.8em] -translate-y-[0.06em] stroke-[2.5]" />;

type Params = Record<string, string | string[] | undefined>;

/**
 * The leaderboard for the filters in `params` (the URL query), computed from `votes`.
 * Rendered on the server from the vote ledger, or in the browser from local votes
 * in the static GitHub Pages build.
 */
export function LeaderboardView({ params, votes: allVotes }: { params: Params; votes: Vote[] }) {
  const task: Task = isTask(params.task) ? params.task : SERVICES[DEFAULT_SERVICE].task;
  const service = serviceForTask(task);
  const domain: DomainId | "all" = isDomain(params.domain) ? params.domain : "all";

  // Language filter: direction for translation (either side may be "any"), one language otherwise.
  const from = task === "translation" ? langParam(params.from) : "";
  const to = task === "translation" ? langParam(params.to) : "";
  const lang = task === "translation" ? "" : langParam(params.lang);

  const votes = allVotes.filter((v) =>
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
  const filterLanguages = languagesFor(service.id);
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
            {service.name}
            <span className="text-muted-foreground">
              <Crumb /> {scope} <Crumb /> {domain === "all" ? "All domains" : domainLabel(domain)}
            </span>
          </h1>
          <p className="text-muted-foreground">
            {total.toLocaleString()} {total === 1 ? "vote" : "votes"} from blind rankings.
          </p>
        </div>
        <Link href={service.href} className={actionClass}>
          Evaluate {service.short}
        </Link>
      </header>

      <div className="space-y-4">
        {/* Services: underline tabs on a divider; domains below: filled tabs. */}
        <div className="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b">
          <TabStrip label="Service" className="-mb-px max-w-full">
            {SERVICE_LIST.map(({ task: t, short, name, icon }) => (
              <TabLink key={t} href={href(t, domain)} icon={icon} current={t === task} variant="underline">
                <span className="sm:hidden">{short}</span>
                <span className="hidden sm:inline">{name}</span>
              </TabLink>
            ))}
          </TabStrip>
          <LeaderboardFilters key={task} languages={filterLanguages} sides={sides} query={query(task, domain)} />
        </div>
        <TabStrip label="Domain">
          <TabLink href={href(task, "all")} icon={LayoutGrid} current={domain === "all"}>
            All
          </TabLink>
          {DOMAINS.map((d) => (
            <TabLink key={d.id} href={href(task, d.id)} icon={d.icon} current={d.id === domain}>
              {d.label}
            </TabLink>
          ))}
        </TabStrip>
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
