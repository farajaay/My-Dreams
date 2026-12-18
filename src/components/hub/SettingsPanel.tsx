"use client";

import type { ReactNode } from "react";
import { setPrefs, usePrefs } from "@/lib/prefs/store";

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <span className="font-semibold text-ink">{label}</span>
      <div role="radiogroup" aria-label={label} className="inline-flex rounded-full bg-calc p-1">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            onClick={() => onChange(o.value)}
            className={`tap rounded-full px-4 text-sm font-semibold transition-colors ${
              value === o.value ? "bg-plum text-white" : "text-taupe hover:text-plum"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SettingsPanel() {
  const p = usePrefs();
  return (
    <section aria-labelledby="settings-h" className="card flex flex-col gap-5 p-5 sm:p-6">
      <h2 id="settings-h" className="text-lg font-bold">
        إعداداتي
      </h2>
      <Segmented
        label="شكل الأرقام"
        value={p.numerals}
        options={[
          { value: "arab", label: "٠١٢٣" },
          { value: "latn", label: "0123" },
        ]}
        onChange={(v) => setPrefs({ numerals: v })}
      />
      <Segmented
        label="طريقة العرض"
        value={p.mode}
        options={[
          { value: "starter", label: "البداية السريعة" },
          { value: "deep", label: "التعمق" },
        ]}
        onChange={(v) => setPrefs({ mode: v })}
      />
      <Segmented
        label="إخفاء المبالغ"
        value={p.privacy ? "on" : "off"}
        options={[
          { value: "off", label: "ظاهرة" },
          { value: "on", label: "مخفية" },
        ]}
        onChange={(v) => setPrefs({ privacy: v === "on" })}
      />
      <Segmented
        label="الخزنة المفتوحة"
        value={p.vault}
        options={[
          { value: "demo", label: "تجربة خيالية" },
          { value: "personal", label: "مساحتي الخاصة" },
        ]}
        onChange={(v) => setPrefs({ vault: v })}
      />
      <p className="rounded-xl bg-sage p-3 text-sm text-emerald">
        كل بياناتكِ تبقى على هذا الجهاز. لا نطلب كلمات مرور بنكية، ولا رموز تحقق، ولا موافقات نفاذ —
        أبداً.
      </p>
    </section>
  );
}
