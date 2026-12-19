"use client";

import Link from "next/link";
import { btn, Notice, PageHeader, ProgressRing, Section, VaultGate } from "@/components/ui/kit";
import { D } from "@/lib/finance-engine/decimal";
import { formatDateAr, todayRiyadh } from "@/lib/format/date";
import { localizeDigits } from "@/lib/format/numbers";
import { GUIDES, STARTER_PATHS } from "@/lib/learn/content";
import { appRoute } from "@/lib/learn/routes";
import { PRODUCTS } from "@/lib/market/products";
import { usePrefs } from "@/lib/prefs/store";
import { setProgress } from "@/lib/vault/learning";
import { useVault } from "@/lib/vault/store";

const JOURNEY = GUIDES.firstYearJourney;

export function RoadmapView() {
  const { entry, id } = useVault();
  const { numerals } = usePrefs();
  // Static header renders on the server, so it paints before the vault opens (LCP).
  const header = (
    <PageHeader
      title="خارطة طريقي"
      term="Roadmap"
      back={{ href: "/learn", label: "تعلّمي واختاري" }}
      intro="ثلاثة مسارات بحسب موعد حلمكِ، ورحلة سنة أولى: مهارة واحدة كل شهر."
    />
  );
  if (entry.status !== "ready")
    return (
      <div className="flex flex-col gap-6">
        {header}
        <VaultGate loading={entry.status === "loading"}>{null}</VaultGate>
      </div>
    );
  const done = entry.doc.learning.journey;
  const count = JOURNEY.filter((m) => done[String(m.month)]).length;
  return (
    <div className="flex flex-col gap-6">
      {header}
      <Section title="مسارات البداية">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {STARTER_PATHS.map((p) => (
            <article
              key={p.id}
              className="flex flex-col gap-2 rounded-xl border border-hairline p-4"
            >
              <h3 className="font-bold text-plum">{p.titleAr}</h3>
              <p className="text-sm">
                <span className="font-semibold">أحلام تناسبه: </span>
                {p.dreamsFitAr}
              </p>
              <p className="text-sm">
                <span className="font-semibold">أدوات للدراسة: </span>
                {p.suggestedToolsAr}
              </p>
              <ul className="flex flex-wrap gap-1.5 text-xs">
                {p.productIds.map((pid) => {
                  const prod = PRODUCTS.find((x) => x.id === pid);
                  return prod ? (
                    <li key={pid} className="rounded-full bg-silk px-2.5 py-1">
                      {prod.nameAr}
                    </li>
                  ) : null;
                })}
              </ul>
              <Notice tone="whisper">{p.safetyWhisperAr}</Notice>
              <Link
                href="/portfolio/products"
                className="mt-auto text-sm font-semibold text-rosewood underline decoration-champagne underline-offset-4"
              >
                قارنيها في الدليل ←
              </Link>
            </article>
          ))}
        </div>
      </Section>
      <Section title="رحلة السنة الأولى">
        <div className="mb-4 flex items-center gap-4">
          <ProgressRing value={new D(count).div(JOURNEY.length)} label="تقدّم رحلة السنة الأولى" />
          <p className="font-bold">
            {localizeDigits(String(count), numerals)} من{" "}
            {localizeDigits(String(JOURNEY.length), numerals)} شهراً
          </p>
        </div>
        <ol className="grid grid-cols-1 gap-3 md:grid-cols-2" data-testid="journey">
          {JOURNEY.map((m) => {
            const key = String(m.month);
            const on = done[key];
            return (
              <li
                key={key}
                className={`flex flex-col gap-1 rounded-xl border p-4 ${on ? "border-emerald/30 bg-sage" : "border-hairline"}`}
              >
                <p className="font-bold">
                  الشهر {localizeDigits(key, numerals)} • {m.skillAr}
                </p>
                <p className="text-sm">تمرين: {m.exerciseAr}</p>
                <p className="text-sm text-taupe">علامة الإنجاز: {m.checkpointAr}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Link href={appRoute(m.appRoute)} className={btn.ghost}>
                    افتحي الأداة ←
                  </Link>
                  {on ? (
                    <button
                      type="button"
                      className={btn.ghost}
                      onClick={() => void setProgress(id, "journey", key, null)}
                      aria-label={`إلغاء إنجاز الشهر ${key}`}
                    >
                      أنجزتِه في {formatDateAr(on, numerals)} ✓
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={btn.secondary}
                      onClick={() => void setProgress(id, "journey", key, todayRiyadh())}
                      aria-label={`أنجزتُ الشهر ${key}`}
                    >
                      أنجزتُه
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </Section>
    </div>
  );
}
