"use client";

import { useSyncExternalStore } from "react";
import type { NumeralSystem } from "@/lib/format/numbers";

export type ExperienceMode = "starter" | "deep";
export type VaultId = "demo" | "personal";

export interface Preferences {
  mode: ExperienceMode;
  privacy: boolean;
  numerals: NumeralSystem;
  vault: VaultId;
}

export const PREFS_KEY = "mmd.prefs.v1";

export const DEFAULT_PREFS: Preferences = {
  mode: "starter",
  privacy: false,
  numerals: "arab",
  vault: "demo",
};

function parse(raw: string | null): Preferences {
  if (!raw) return DEFAULT_PREFS;
  try {
    const p = JSON.parse(raw) as Partial<Preferences>;
    return {
      mode: p.mode === "deep" ? "deep" : "starter",
      privacy: p.privacy === true,
      numerals: p.numerals === "latn" ? "latn" : "arab",
      vault: p.vault === "personal" ? "personal" : "demo",
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

let current: Preferences | null = null;
const listeners = new Set<() => void>();

function read(): Preferences {
  if (current) return current;
  current = typeof window === "undefined" ? DEFAULT_PREFS : parse(localStorage.getItem(PREFS_KEY));
  return current;
}

/** Mirror prefs onto <html> so CSS (privacy blur) and the pre-paint script agree. */
export function applyToDocument(p: Preferences) {
  if (typeof document === "undefined") return;
  const el = document.documentElement;
  el.dataset.privacy = p.privacy ? "on" : "off";
  el.dataset.mode = p.mode;
  el.dataset.vault = p.vault;
}

export function setPrefs(patch: Partial<Preferences>) {
  const next = { ...read(), ...patch };
  current = next;
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(next));
  } catch {
    /* storage may be unavailable (private mode) — keep in memory */
  }
  applyToDocument(next);
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === PREFS_KEY) {
      current = parse(e.newValue);
      applyToDocument(current);
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function usePrefs(): Preferences {
  return useSyncExternalStore(subscribe, read, () => DEFAULT_PREFS);
}

/** Test helper. */
export function __resetPrefsForTests() {
  current = null;
  listeners.clear();
}

/** Inline, dependency-free script run before first paint (avoids flashing unblurred amounts). */
export const PREPAINT_SCRIPT = `(function(){try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(
  PREFS_KEY,
)})||"{}");var e=document.documentElement;e.dataset.privacy=p.privacy===true?"on":"off";e.dataset.mode=p.mode==="deep"?"deep":"starter";e.dataset.vault=p.vault==="personal"?"personal":"demo";}catch(_){}})();`;
