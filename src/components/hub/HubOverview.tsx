"use client";

import Link from "next/link";
import { hubById, type HubId } from "@/lib/navigation/hubs";
import { formatInteger } from "@/lib/format/numbers";
import { setPrefs, usePrefs } from "@/lib/prefs/store";

export function HubOverview({
  hubId,
  exclude = [],
  showHeader = true,
}: {
  hubId: HubId;
  exclude?: string[];
  showHeader?: boolean;
}) {
  const hub = hubById(hubId);
  const { mode, numerals } = usePrefs();
  const sections = hub.sections.filter((s) => !exclude.includes(s.id));
  const visible = sections.filter((s) => mode === "deep" || !s.deepOnly);
  const hidden = sections.length - visible.length;

  return (
    <div className="flex flex-col gap-6">
      {showHeader && (
        <header>
          <h1 className="text-2xl font-extrabold text-plum sm:text-3xl">{hub.title}</h1>
          <p className="mt-1 text-taupe">{hub.intro}</p>
        </header>
      )}

      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {visible.map((s) =>
          s.href ? (
            <li key={s.id}>
              <Link
                href={s.href}
                className="card flex h-full flex-col gap-2 p-5 transition-shadow hover:shadow-[var(--shadow-lift)]"
              >
                <h2 className="text-lg font-bold text-ink">
                  {s.title}
                  <bdi className="term font-normal">{s.term}</bdi>
                </h2>
                <p className="text-sm text-ink/90">{s.summary}</p>
                <span className="mt-auto text-sm font-semibold text-rosewood">افتحي الأداة ←</span>
              </Link>
            </li>
          ) : (
            <li key={s.id} id={s.id} className="card flex flex-col gap-2 p-5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-lg font-bold text-ink">
                  {s.title}
                  <bdi className="term font-normal">{s.term}</bdi>
                </h2>
                <span className="shrink-0 rounded-full bg-calc px-3 py-1 text-xs font-semibold text-taupe">
                  قيد البناء · المرحلة {formatInteger(s.milestone, numerals)}
                </span>
              </div>
              <p className="text-sm text-ink/90">{s.summary}</p>
              {mode === "deep" && (
                <p className="text-xs text-taupe">يحلّ محل الورقة {s.sheets} في ملف الإكسل.</p>
              )}
            </li>
          ),
        )}
      </ul>

      {hidden > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-dashed border-champagne bg-silk p-4">
          <p className="text-sm text-taupe">
            {formatInteger(hidden, numerals)} أدوات متقدمة مخفية لتبقى البداية هادئة.
          </p>
          <button
            type="button"
            onClick={() => setPrefs({ mode: "deep" })}
            className="tap rounded-full bg-rosewood px-5 text-sm font-semibold text-white hover:bg-plum"
          >
            اعرضيها في مسار التعمق
          </button>
        </div>
      )}
    </div>
  );
}
