"use client";

import { setPrefs, usePrefs } from "@/lib/prefs/store";
import { IconEye, IconEyeOff, IconUser } from "@/components/ui/icons";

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
