"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePrefs, type VaultId } from "@/lib/prefs/store";
import { demoVault, emptyVault, normalizeVault, type VaultDoc } from "./model";

type Entry =
  { status: "loading" } | { status: "ready"; doc: VaultDoc } | { status: "error"; message: string };

const entries = new Map<VaultId, Entry>();
const listeners = new Set<() => void>();
const LOADING: Entry = { status: "loading" };
const emit = () => listeners.forEach((l) => l());

/**
 * Dexie (~100 KiB) is loaded on first vault access, not with the page: the shell
 * renders and paints before IndexedDB is needed.
 */
const openVault = async (id: VaultId) => (await import("./db")).openVault(id);

export async function loadVault(id: VaultId): Promise<VaultDoc> {
  const db = await openVault(id);
  const row = await db.docs.get("state");
  if (row) return normalizeVault(row.doc);
  const now = new Date().toISOString();
  const doc = id === "demo" ? demoVault(now) : emptyVault(id, now);
  await db.docs.put({ key: "state", doc });
  return doc;
}

/** Optimistic-concurrency write: the stored revision must match the one being edited. */
export async function saveVault(next: VaultDoc, expectedRevision: number): Promise<VaultDoc> {
  const db = await openVault(next.vaultId);
  return db.transaction("rw", db.docs, async () => {
    const cur = await db.docs.get("state");
    if (cur && cur.doc.revision !== expectedRevision) throw new Error("revision_conflict");
    const doc = { ...next, revision: expectedRevision + 1, updatedAt: new Date().toISOString() };
    await db.docs.put({ key: "state", doc });
    return doc;
  });
}

async function refresh(id: VaultId) {
  try {
    entries.set(id, { status: "ready", doc: await loadVault(id) });
  } catch (e) {
    entries.set(id, { status: "error", message: e instanceof Error ? e.message : "unknown" });
  }
  emit();
}

/** Apply a pure update to the active vault and persist it. */
export async function updateVault(id: VaultId, fn: (doc: VaultDoc) => VaultDoc): Promise<void> {
  const cur = entries.get(id);
  const base = cur?.status === "ready" ? cur.doc : await loadVault(id);
  const saved = await saveVault(fn(structuredClone(base)), base.revision);
  entries.set(id, { status: "ready", doc: saved });
  emit();
}

export async function resetVault(id: VaultId): Promise<void> {
  const db = await openVault(id);
  await db.docs.delete("state");
  await refresh(id);
}

export function useVault(): { id: VaultId; entry: Entry } {
  const { vault } = usePrefs();
  const entry = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => entries.get(vault) ?? LOADING,
    () => LOADING,
  );
  useEffect(() => {
    if (!entries.has(vault)) {
      entries.set(vault, LOADING);
      void refresh(vault);
    }
  }, [vault]);
  return { id: vault, entry };
}

/** Test helper. */
export function __resetVaultCache() {
  entries.clear();
}
