/** JSON with exact money: bigint halalas travel as {"$h":"12345"}; nothing is rounded or floated. */
import type { VaultDoc } from "@/lib/vault/model";

export function vaultToJson(doc: VaultDoc): string {
  return JSON.stringify(doc, (_k, v: unknown) =>
    typeof v === "bigint" ? { $h: v.toString() } : v,
  );
}

export function vaultFromJson(text: string): unknown {
  return JSON.parse(text, (_k, v: unknown) => {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const o = v as Record<string, unknown>;
      const keys = Object.keys(o);
      if (keys.length === 1 && keys[0] === "$h" && typeof o.$h === "string" && /^-?\d+$/.test(o.$h))
        return BigInt(o.$h);
    }
    return v;
  });
}

/** Minimal structural check before anything touches IndexedDB. */
export function looksLikeVault(x: unknown): x is VaultDoc {
  if (!x || typeof x !== "object") return false;
  const d = x as Record<string, unknown>;
  return (
    typeof d.schema === "number" &&
    typeof d.revision === "number" &&
    typeof d.profile === "object" &&
    d.profile !== null &&
    Array.isArray(d.dreams) &&
    typeof d.onboarding === "object"
  );
}
