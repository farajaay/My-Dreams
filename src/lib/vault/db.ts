/**
 * Two strictly isolated local vaults, each in its OWN IndexedDB database.
 * No query can ever span both: isolation is physical, not a filter.
 * Schema grows in later milestones (ledger, dreams, wallet, lessons).
 */
import Dexie, { type Table } from "dexie";
import type { VaultId } from "@/lib/prefs/store";

export interface SettingRow {
  key: string;
  value: string;
  updatedAt: string;
}

export interface MetaRow {
  key: "vault";
  vaultId: VaultId;
  createdAt: string;
  schema: number;
}

export class VaultDB extends Dexie {
  settings!: Table<SettingRow, string>;
  meta!: Table<MetaRow, string>;

  constructor(readonly vaultId: VaultId) {
    super(vaultDbName(vaultId));
    this.version(1).stores({ settings: "key", meta: "key" });
  }
}

export function vaultDbName(id: VaultId): string {
  return id === "demo" ? "mmd_vault_demo" : "mmd_vault_personal";
}

const cache = new Map<VaultId, VaultDB>();

export async function openVault(id: VaultId): Promise<VaultDB> {
  let db = cache.get(id);
  if (!db) {
    db = new VaultDB(id);
    cache.set(id, db);
  }
  const meta = await db.meta.get("vault");
  if (!meta) {
    await db.meta.put({
      key: "vault",
      vaultId: id,
      createdAt: new Date().toISOString(),
      schema: 1,
    });
  } else if (meta.vaultId !== id) {
    throw new Error("Vault integrity error: database belongs to another vault");
  }
  return db;
}

export async function closeAllVaults() {
  for (const db of cache.values()) db.close();
  cache.clear();
}
