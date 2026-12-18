"use client";

import { useMemo } from "react";
import { buildOverview, dailyGuidance } from "@/lib/finance-engine/overview";
import { todayRiyadh } from "@/lib/format/date";
import { useVault } from "./store";

export function useOverview() {
  const { id, entry } = useVault();
  const asOf = todayRiyadh();
  return useMemo(() => {
    if (entry.status !== "ready") return { id, status: entry.status, asOf } as const;
    const doc = entry.doc;
    const overview = buildOverview({
      asOf,
      profile: doc.profile,
      dreams: doc.dreams,
      wallet: doc.wallet,
    });
    const guidance = dailyGuidance(overview, doc.onboarding.completedAt !== null);
    return { id, status: "ready", asOf, doc, overview, guidance } as const;
  }, [id, entry, asOf]);
}
