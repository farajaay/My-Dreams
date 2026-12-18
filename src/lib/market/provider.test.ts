import { describe, expect, it, vi } from "vitest";
import { getQuotes } from "./provider";

const json = (body: unknown, ok = true) =>
  Promise.resolve({ ok, json: () => Promise.resolve(body) } as Response);

describe("getQuotes", () => {
  it("returns missing (never 0) when no key is configured, and ignores unknown symbols", async () => {
    const r = await getQuotes(["9403.SR", "EVIL"], undefined);
    expect(r.configured).toBe(false);
    expect(r.quotes).toHaveLength(1);
    expect(r.quotes[0]).toMatchObject({
      symbol: "9403.SR",
      status: "missing",
      price: null,
      reason: "not_configured",
    });
  });

  it("uses the provider timestamp and keeps the price as a string", async () => {
    const f = vi.fn((url: string) => {
      expect(url).toContain("symbol=9403");
      expect(url).toContain("exchange=Tadawul");
      return json({ close: "54.12000", timestamp: 1_797_000_000 });
    });
    const r = await getQuotes(["9403.SR"], "k", f);
    expect(r.quotes[0]).toMatchObject({ status: "ok", price: "54.12", currency: "SAR" });
    expect(r.quotes[0]!.observedAt).toBe(new Date(1_797_000_000_000).toISOString());
  });

  it("maps provider errors and invalid prices to missing", async () => {
    const err = await getQuotes(["9403.SR"], "k", () => json({ status: "error", message: "x" }));
    expect(err.quotes[0]!.status).toBe("missing");
    const zero = await getQuotes(["9403.SR"], "k", () => json({ close: "0", timestamp: 1 }));
    expect(zero.quotes[0]!.price).toBeNull();
    const thrown = await getQuotes(["9403.SR"], "k", () => Promise.reject(new Error("net")));
    expect(thrown.quotes[0]!.reason).toBe("provider_error");
  });

  it("derives SAR per gram of gold from XAU/USD and USD/SAR with the older timestamp", async () => {
    const f = (url: string) =>
      url.includes("XAU")
        ? json({ close: "3110.34768", timestamp: 200 })
        : json({ close: "3.75", timestamp: 100 });
    const r = await getQuotes(["XAU_SAR_G"], "k", f);
    expect(r.quotes[0]!.price).toBe("375");
    expect(r.quotes[0]!.observedAt).toBe(new Date(100_000).toISOString());
  });
});
