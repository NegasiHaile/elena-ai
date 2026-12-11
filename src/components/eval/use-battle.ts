"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import type { Reveal } from "@/lib/battle";
import type { DomainId } from "@/constants/domains";
import type { BattleOutput } from "@/lib/inference/types";
import { startLocalBattle, submitLocalVote } from "@/lib/local-arena";
import { STATIC } from "@/lib/static";

export type BattleState =
  | { status: "idle" }
  | { status: "running" }
  | { status: "rating"; token: string; outputs: BattleOutput[]; submitting: boolean }
  | { status: "revealed"; token: string; outputs: BattleOutput[]; reveal: Reveal };

export type VotePayload = {
  ranking: number[];
  scores: number[];
  domain: DomainId;
};

async function request<T>(url: string, init: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Request failed");
  return data as T;
}

export function useBattle() {
  const [state, setState] = useState<BattleState>({ status: "idle" });

  const start = useCallback(async (body: FormData | Record<string, unknown>) => {
    setState({ status: "running" });
    try {
      const init: RequestInit =
        body instanceof FormData
          ? { method: "POST", body }
          : { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } };
      // The static GitHub Pages build has no server: rounds run in the browser.
      const data = STATIC
        ? await startLocalBattle(body)
        : await request<{ token: string; outputs: BattleOutput[] }>("/api/battles", init);
      setState({ status: "rating", submitting: false, token: data.token, outputs: data.outputs });
    } catch (err) {
      toast.error((err as Error).message);
      setState({ status: "idle" });
    }
  }, []);

  const vote = useCallback(
    async (payload: VotePayload) => {
      if (state.status !== "rating") return;
      setState({ ...state, submitting: true });
      try {
        const reveal = STATIC
          ? await submitLocalVote({ token: state.token, ...payload })
          : await request<Reveal>("/api/votes", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ token: state.token, ...payload }),
            });
        setState({ status: "revealed", token: state.token, outputs: state.outputs, reveal });
      } catch (err) {
        toast.error((err as Error).message);
        setState({ ...state, submitting: false });
      }
    },
    [state],
  );

  const reset = useCallback(() => setState({ status: "idle" }), []);

  return { state, start, vote, reset };
}

export type Battle = ReturnType<typeof useBattle>;
