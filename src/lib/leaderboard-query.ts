import { isDomain } from "@/constants/domains";
import { getLanguage } from "@/constants/languages";
import { DEFAULT_SERVICE, isTask, SERVICES } from "@/constants/services";
import type { LeaderboardQuery } from "./api/types";

type Params = Record<string, string | string[] | undefined> | URLSearchParams;

/**
 * Read a leaderboard query from URL parameters (the page's URL or an API
 * request), dropping anything invalid: unknown task or domain → the
 * defaults; unknown language → any. Pure, so the page and the API agree.
 */
export function parseLeaderboardQuery(params: Params): LeaderboardQuery {
  const get = (key: string) => {
    const v = params instanceof URLSearchParams ? params.get(key) : params[key];
    return typeof v === "string" ? v : undefined;
  };
  const lang = (key: string) => (getLanguage(get(key) ?? "") ? get(key)! : "");
  const task = isTask(get("task")) ? (get("task") as LeaderboardQuery["task"]) : SERVICES[DEFAULT_SERVICE].task;
  const domain = isDomain(get("domain")) ? (get("domain") as LeaderboardQuery["domain"]) : "all";
  const translation = task === "translation";
  return { task, domain, from: translation ? lang("from") : "", to: translation ? lang("to") : "", lang: translation ? "" : lang("lang") };
}
