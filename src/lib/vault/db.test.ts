import { afterEach, describe, expect, it } from "vitest";
import { closeAllVaults, openVault, vaultDbName } from "./db";

describe("vault isolation", () => {
  afterEach(closeAllVaults);

  it("uses physically separate databases", () => {
    expect(vaultDbName("demo")).not.toBe(vaultDbName("personal"));
  });

  it("a write in the demo vault never appears in the personal vault", async () => {
    const demo = await openVault("demo");
    const personal = await openVault("personal");
    await demo.settings.put({ key: "x", value: "demo-only", updatedAt: "2026-12-18" });
    expect(await personal.settings.get("x")).toBeUndefined();
    expect((await demo.settings.get("x"))?.value).toBe("demo-only");
    expect((await personal.meta.get("vault"))?.vaultId).toBe("personal");
  });
});
