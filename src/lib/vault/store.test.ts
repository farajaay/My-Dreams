import { afterEach, describe, expect, it } from "vitest";
import { buildOverview } from "@/lib/finance-engine/overview";
import { sar } from "@/lib/finance-engine/money";
import { closeAllVaults } from "./db";
import { loadVault, saveVault, updateVault, __resetVaultCache } from "./store";

describe("vault store", () => {
  afterEach(async () => {
    __resetVaultCache();
    await closeAllVaults();
  });

  it("seeds the demo from the kit and keeps personal empty («غير مُدخل بعد» ≠ 0)", async () => {
    const demo = await loadVault("demo");
    const personal = await loadVault("personal");
    expect(demo.profile.confirmedCash).toBe(sar(100000));
    expect(personal.profile.confirmedCash).toBeNull();
    expect(personal.onboarding.completedAt).toBeNull();
  });

  it("persists updates with revision checks and never leaks across vaults", async () => {
    await updateVault("personal", (d) => ({
      ...d,
      profile: { ...d.profile, confirmedCash: sar(0) },
    }));
    const p = await loadVault("personal");
    expect(p.profile.confirmedCash).toBe(sar(0));
    expect(p.revision).toBe(1);
    await expect(saveVault(p, 0)).rejects.toThrow("revision_conflict");
    expect((await loadVault("demo")).revision).toBe(0);
  });

  it("demo overview: 120k net worth, protected reserve, wallet and reservations add up exactly", async () => {
    const d = await loadVault("demo");
    const o = buildOverview({
      asOf: "2026-12-18",
      profile: d.profile,
      dreams: d.dreams,
      wallet: d.wallet,
    });
    expect(o.netWorth).toBe(sar(120000));
    expect(o.emergencyTarget).toBe(sar(24000));
    expect(o.emergencyFull).toBe(true);
    expect(o.emergencyMonthsCovered).toBe(4);
    expect(o.wallet!.availableNow).toBe(sar(2250));
    expect(o.dreamsReserved).toBe(sar(38500));
    expect(o.freeCash).toBe(sar(35250));
    const cashBuckets = o.allocation
      .filter((a) => a.key !== "invested" && a.key !== "gold")
      .reduce((s, a) => s + a.value, 0n);
    expect(cashBuckets).toBe(sar(100000)); // no double counting
    expect(o.projection).toHaveLength(25);
    expect(o.projection[0]!.value).toBe(sar(120000));
  });
});
