/// <reference lib="webworker" />
import { simulate, type SimInput } from "@/lib/finance-engine/simulation";

self.onmessage = (e: MessageEvent<SimInput>) => {
  try {
    self.postMessage({ ok: true, result: simulate(e.data) });
  } catch (err) {
    self.postMessage({ ok: false, error: err instanceof Error ? err.message : "error" });
  }
};
