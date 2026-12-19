"use client";

import { setPrefs, usePrefs } from "@/lib/prefs/store";
import { useEffect, useState } from "react";
import { IconEye, IconEyeOff, IconRefresh, IconUser } from "@/components/ui/icons";
import { localizeDigits } from "@/lib/format/numbers";
import { useVault } from "@/lib/vault/store";

export function ModeToggle() {
  const { mode } = usePrefs();
  const opt = (value: "starter" | "deep", label: string) => {
    const active = mode === value;
    return (
      <button
        type="button"
        role="radio"
        aria-checked={active}
        onClick={() => setPrefs({ mode: value })}
        className={`tap rounded-full px-4 text-sm font-semibold transition-colors ${
          active ? "bg-champagne text-plum-deep shadow-sm" : "text-white/85 hover:text-white"
        }`}
      >
        {label}
      </button>
    );
  };
  return (
    <div
      role="radiogroup"
      aria-label="طريقة العرض"
      className="inline-flex rounded-full bg-white/10 p-1 ring-1 ring-white/15"
    >
      {opt("starter", "مسار البداية السريعة")}
      {opt("deep", "مسار التعمق")}
    </div>
  );
}

export function PrivacyToggle() {
  const { privacy } = usePrefs();
  return (
    <button
      type="button"
      aria-pressed={privacy}
      onClick={() => setPrefs({ privacy: !privacy })}
      className="tap inline-flex items-center gap-2 rounded-full bg-white/10 px-4 text-sm font-semibold text-white ring-1 ring-white/15 transition-colors hover:bg-white/15"
    >
      {privacy ? <IconEyeOff className="text-champagne" /> : <IconEye className="text-champagne" />}
      <span>{privacy ? "إظهار الأرقام" : "إخفاء الأرقام"}</span>
    </button>
  );
}

export function VaultSwitcher() {
  const { vault } = usePrefs();
  const isDemo = vault === "demo";
  return (
    <button
      type="button"
      onClick={() => setPrefs({ vault: isDemo ? "personal" : "demo" })}
      aria-label={
        isDemo
          ? "أنتِ في التجربة الخيالية — انتقلي إلى مساحتي الخاصة"
          : "أنتِ في مساحتكِ الخاصة — انتقلي إلى التجربة الخيالية"
      }
      className="tap inline-flex items-center gap-2 rounded-full bg-white/10 px-4 text-sm font-semibold text-white ring-1 ring-white/15 transition-colors hover:bg-white/15"
    >
      <IconUser className="text-champagne" />
      <span>{isDemo ? "تجربة خيالية" : "مساحتي الخاصة"}</span>
    </button>
  );
}

/** «تحديث البيانات»: refreshes read-only prices for what this vault holds. Never trades. */
export function RefreshDataButton() {
  const { id, entry } = useVault();
  const { numerals } = usePrefs();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 8000);
    return () => clearTimeout(t);
  }, [msg]);
  return (
    <div className="relative">
      <button
        type="button"
        disabled={busy || entry.status !== "ready"}
        onClick={async () => {
          if (entry.status !== "ready") return;
          setBusy(true);
          // Loaded on demand: keeps the ledger engine, product registry and quote client
          // out of the bundle every page loads.
          try {
            const { REFRESH_MESSAGE, refreshVaultQuotes } = await import("@/lib/market/client");
            const out = await refreshVaultQuotes(id, entry.doc);
            setMsg(
              out.kind === "done"
                ? `حُدّث ${localizeDigits(String(out.updated), numerals)} سعر.`
                : REFRESH_MESSAGE[out.kind],
            );
          } catch {
            // The client chunk itself could not load (offline before it was cached).
            setMsg("تعذّر الاتصال الآن. أسعاركِ السابقة باقية كما هي مع تاريخها.");
          } finally {
            setBusy(false);
          }
        }}
        className="tap inline-flex items-center gap-2 rounded-full bg-white/10 px-4 text-sm font-semibold text-white ring-1 ring-white/15 transition-colors hover:bg-white/15 disabled:opacity-60"
      >
        <IconRefresh className={`text-champagne ${busy ? "motion-safe:animate-spin" : ""}`} />
        <span>{busy ? "جارٍ التحديث…" : "تحديث البيانات"}</span>
      </button>
      <p
        role="status"
        className={
          msg
            ? "absolute end-0 top-full z-20 mt-2 w-72 rounded-xl bg-silk p-3 text-sm text-ink shadow-[var(--shadow-lift)]"
            : "sr-only"
        }
      >
        {msg}
      </p>
    </div>
  );
}
