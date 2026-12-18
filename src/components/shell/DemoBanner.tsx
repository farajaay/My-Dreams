"use client";

import { setPrefs, usePrefs } from "@/lib/prefs/store";

/** Persistent, screen-reader-visible notice while the synthetic vault is open. */
export function DemoBanner() {
  const { vault } = usePrefs();
  if (vault !== "demo") return null;
  return (
    <section
      aria-label="تنبيه التجربة الخيالية"
      className="mx-auto mt-4 flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-8"
      data-testid="demo-banner"
    >
      <p className="inline-flex items-center gap-2 rounded-full border border-champagne/60 bg-champagne-soft/60 px-4 py-2 text-sm text-ink">
        <span aria-hidden className="h-2 w-2 rounded-full bg-champagne" />
        تجربة خيالية — كل الأرقام هنا للتوضيح فقط، وليست بياناتكِ.
      </p>
      <button
        type="button"
        onClick={() => setPrefs({ vault: "personal" })}
        className="tap rounded-full px-4 text-sm font-semibold text-rosewood underline decoration-champagne underline-offset-4 hover:text-plum"
      >
        انتقلي إلى مساحتي الخاصة
      </button>
    </section>
  );
}
