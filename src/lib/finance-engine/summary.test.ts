import { describe, expect, it } from "vitest";
import { DEMO_VAULT } from "@/data/demo-vault";
import { sar } from "./money";
import { summarize } from "./summary";

describe("dashboard summary (demo vault)", () => {
  const s = summarize(DEMO_VAULT);
  it("net worth is the sum of non-overlapping buckets (no double counting of dreams)", () => {
    expect(s.netWorth).toBe(sar("425000"));
  });
  it("reports 6 months of reserve and +4.2% month change", () => {
    expect(s.reserveMonths).toBe(6);
    expect(s.monthChange!.times(100).toFixed(1)).toBe("4.2");
  });
  it("computes dream progress", () => {
    expect(s.dreams.map((d) => d.progress!.times(100).toFixed(0))).toEqual([
      "68",
      "85",
      "45",
      "90",
    ]);
  });
});
