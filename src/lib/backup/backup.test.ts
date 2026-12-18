import { webcrypto } from "node:crypto";
import { describe, expect, it } from "vitest";
import { sar } from "@/lib/finance-engine/money";
import { demoVault } from "@/lib/vault/model";
import { BackupError, decryptBackup, encryptBackup } from "./crypto";
import { vaultFromJson, vaultToJson } from "./serialize";

const C = webcrypto as unknown as Crypto;
const doc = demoVault("2026-12-18T09:00:00.000Z");

describe("serialize", () => {
  it("round-trips bigint halalas exactly", () => {
    const back = vaultFromJson(vaultToJson(doc)) as typeof doc;
    expect(back.profile.confirmedCash).toBe(sar(100000));
    expect(back.ledger.events).toEqual(doc.ledger.events);
    expect(back).toEqual(doc);
  });
});

describe("encrypted backup", () => {
  it("round-trips with the right passphrase and hides content", async () => {
    const file = await encryptBackup(doc, "correct horse battery", C);
    expect(file).not.toContain("سارة");
    expect(file).not.toContain("100000");
    expect(await decryptBackup(file, "correct horse battery", C)).toEqual(doc);
  });
  it("rejects a wrong passphrase, a weak one, and a tampered file", async () => {
    const file = await encryptBackup(doc, "correct horse battery", C);
    await expect(decryptBackup(file, "wrong horse battery!", C)).rejects.toMatchObject({
      code: "wrong_passphrase",
    });
    await expect(encryptBackup(doc, "short", C)).rejects.toBeInstanceOf(BackupError);
    const env = JSON.parse(file);
    env.data = env.data.slice(0, -4) + "AAAA";
    await expect(
      decryptBackup(JSON.stringify(env), "correct horse battery", C),
    ).rejects.toMatchObject({ code: "wrong_passphrase" });
    await expect(decryptBackup("not json", "x", C)).rejects.toMatchObject({ code: "bad_file" });
  });
});
