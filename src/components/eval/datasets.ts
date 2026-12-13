"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import type { DatasetDetail, DatasetSummary } from "@/lib/api/types";

export type SampleDatasets = {
  /** Every dataset (GET /api/datasets), for the Data dropdown. */
  list: DatasetSummary[];
  /** The first one, with its prompts (GET /api/datasets/:id). */
  first: DatasetDetail;
};

/**
 * The sample datasets, fetched from the API when the page opens; null until
 * they arrive (or if there are none). Pages start on custom input;
 * `onArrive` runs once when the datasets come in, to move to the samples;
 * `onNone` runs instead when there are none or they can't be fetched.
 */
export function useSampleDatasets(
  onArrive?: (samples: SampleDatasets) => void,
  onNone?: () => void,
): SampleDatasets | null {
  const [data, setData] = useState<SampleDatasets | null>(null);
  const arrive = useRef(onArrive);
  const none = useRef(onNone);
  useEffect(() => {
    // always the latest render's callbacks
    arrive.current = onArrive;
    none.current = onNone;
  });
  useEffect(() => {
    let live = true;
    api
      .datasets()
      .then(async (list) => {
        if (!list.length) return live && none.current?.();
        const samples = { list, first: await api.dataset(list[0].id) };
        if (!live) return;
        setData(samples);
        arrive.current?.(samples);
      })
      .catch((err: Error) => {
        if (!live) return;
        none.current?.();
        toast.error(`Sample data unavailable: ${err.message}`);
      });
    return () => {
      live = false;
    };
  }, []);
  return data;
}
