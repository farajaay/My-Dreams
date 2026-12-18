"use client";

import { simulate, type SimInput, type SimResult } from "@/lib/finance-engine/simulation";

/** Runs the Monte Carlo in a Web Worker; falls back to the main thread where workers are unavailable. */
export function runSimulation(input: SimInput): Promise<SimResult> {
  if (typeof Worker === "undefined") return Promise.resolve(simulate(input));
  return new Promise((resolve, reject) => {
    let w: Worker;
    try {
      w = new Worker(new URL("../../workers/simulate.worker.ts", import.meta.url), {
        type: "module",
      });
    } catch {
      resolve(simulate(input));
      return;
    }
    w.onmessage = (
      e: MessageEvent<{ ok: true; result: SimResult } | { ok: false; error: string }>,
    ) => {
      w.terminate();
      if (e.data.ok) resolve(e.data.result);
      else reject(new Error(e.data.error));
    };
    w.onerror = () => {
      w.terminate();
      try {
        resolve(simulate(input));
      } catch (err) {
        reject(err instanceof Error ? err : new Error("simulation"));
      }
    };
    w.postMessage(input);
  });
}
