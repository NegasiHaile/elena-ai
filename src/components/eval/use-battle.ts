"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import type { DomainId } from "@/constants/domains";
import type { Winner } from "@/lib/models";
import { api } from "@/lib/api/client";
import type { Evaluations } from "@/constants/services";
import type { BattleOutput, BattleRequest, Reveal } from "@/lib/api/types";

export type BattleState =
  | { status: "idle" }
  /** fresh: the previous round's outputs no longer apply (e.g. another language), so don't keep them on screen. */
  | { status: "running"; fresh?: boolean }
  | { status: "rating"; token: string; outputs: BattleOutput[]; evaluations: Evaluations; submitting: boolean }
  | { status: "revealed"; token: string; outputs: BattleOutput[]; evaluations: Evaluations; reveal: Reveal };

export type VotePayload = {
  /** Slots from best to worst, if the round asks for an order. */
  ranking?: number[];
  /** Stars per slot, if the round asks for them. */
  scores?: number[];
  /** The better output, if the round asks for it. */
  winner?: Winner;
  domain: DomainId;
};

/** One round at a time: start it (POST /api/battles), then vote on it (POST /api/votes). */
export function useBattle() {
  const [state, setState] = useState<BattleState>({ status: "idle" });

  const start = useCallback(async (body: BattleRequest | FormData, { fresh = false } = {}) => {
    setState({ status: "running", fresh });
    try {
      const round = await api.startBattle(body);
      setState({ status: "rating", submitting: false, token: round.token, outputs: round.outputs, evaluations: round.evaluations });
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
        const reveal = await api.vote({ token: state.token, ...payload });
        setState({ status: "revealed", token: state.token, outputs: state.outputs, evaluations: state.evaluations, reveal });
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
