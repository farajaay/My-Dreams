"use client";

import Link from "next/link";
import { useState } from "react";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { Badge, btn, Notice, PageHeader, Section } from "@/components/ui/kit";
import { localizeDigits } from "@/lib/format/numbers";
import { WIZARD } from "@/lib/learn/content";
import { rankProducts, type WizardAnswers } from "@/lib/learn/wizard";
import { PRODUCTS } from "@/lib/market/products";
import { usePrefs } from "@/lib/prefs/store";

type Q = keyof WizardAnswers;
const BADGE_TONE = {
  "ملاءمة عالية جداً": "verified",
  "خيار مناسب للدراسة": "calm",
  "للتنويع الثانوي": "whisper",
} as const;

export function WizardTool() {
  const { numerals } = usePrefs();
  const [a, setA] = useState<Partial<WizardAnswers>>({});
  const [showExcluded, setShowExcluded] = useState(false);
  const complete = WIZARD.questions.every((q) => a[q.id as Q]);
  const result = complete ? rankProducts(PRODUCTS, a as WizardAnswers) : null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={WIZARD.titleAr}
        term="Fund Selection Wizard"
        back={{ href: "/learn", label: "تعلّمي واختاري" }}
        intro={WIZARD.subtitleAr}
      />
      <Notice tone="whisper">{WIZARD.disclaimerAr}</Notice>

      <form className="flex flex-col gap-5" onSubmit={(e) => e.preventDefault()}>
        {WIZARD.questions.map((q, i) => (
          <fieldset key={q.id} className="card p-5">
            <legend className="sr-only">{q.questionAr}</legend>
            <p aria-hidden className="mb-3 font-bold text-plum">
              {localizeDigits(String(i + 1), numerals)}. {q.questionAr}
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {q.options.map((o) => {
                const on = a[q.id as Q] === o.value;
                return (
                  <label
                    key={o.value}
                    className={`tap flex cursor-pointer flex-col rounded-xl border p-3 transition-colors ${on ? "border-plum bg-petal" : "border-hairline bg-input hover:bg-silk"}`}
                  >
                    <span className="flex items-center gap-2 font-semibold">
                      <input
                        type="radio"
                        name={q.id}
                        value={o.value}
                        checked={on}
                        onChange={() => setA((s) => ({ ...s, [q.id]: o.value }))}
                        className="accent-plum"
                      />
                      {o.labelAr}
                    </span>
                    <span className="ms-6 text-xs text-taupe">{o.hintAr}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}
        {Object.keys(a).length > 0 && (
          <button type="button" className={`${btn.ghost} w-fit`} onClick={() => setA({})}>
            ابدئي من جديد
          </button>
        )}
      </form>

      {!complete && (
        <p className="text-sm text-taupe" role="status">
          أجيبي عن الأسئلة الأربعة لتظهر النتائج.
        </p>
      )}

      {result && (
        <Section title="أدوات تستحق الدراسة">
          <Notice tone={result.guarded ? "attention" : "calm"} role="status">
            {result.guarded
              ? "لأن موعد حلمكِ قريب أو غير قابل للتأجيل، استبعدنا تلقائياً الأسهم والأصول عالية التذبذب لحماية رأس مالكِ."
              : "النتائج مرتبة حسب أفق حلمكِ وأولويتكِ — قارني الرسوم ومدة الاسترداد وافتحي نشرة الصندوق قبل أي قرار."}
          </Notice>
          {result.matches.length === 0 ? (
            <p className="mt-4 text-taupe">
              لا توجد أداة تطابق كل إجاباتكِ. جرّبي تفضيلاً أوسع، أو راجعي «خارطة طريقي».
            </p>
          ) : (
            <ol className="mt-4 flex flex-col gap-3" data-testid="wizard-results">
              {result.matches.map((m) => (
                <li key={m.product.id} className="rounded-xl border border-hairline p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold">{m.product.nameAr}</h3>
                    <Badge tone={BADGE_TONE[m.badge]}>{m.badge}</Badge>
                  </div>
                  <ul className="mt-2 list-inside list-disc text-sm">
                    {m.reasons.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                  <p className="mt-2 text-sm text-taupe">انتبهي: {m.product.risksAndFeesAr}</p>
                  <div className="mt-2 flex flex-wrap gap-3 text-sm">
                    <ExternalLink href={m.product.officialUrl}>الصفحة الرسمية</ExternalLink>
                    <Link
                      href="/portfolio/products"
                      className="font-semibold text-rosewood underline decoration-champagne underline-offset-4"
                    >
                      قارنيها في الدليل
                    </Link>
                  </div>
                </li>
              ))}
            </ol>
          )}
          <button
            type="button"
            className={`${btn.ghost} mt-3`}
            aria-expanded={showExcluded}
            onClick={() => setShowExcluded((x) => !x)}
          >
            {showExcluded ? "إخفاء" : "لماذا استُبعدت بقية الأدوات؟"} (
            {localizeDigits(String(result.excluded.length), numerals)})
          </button>
          {showExcluded && (
            <ul className="mt-2 grid grid-cols-1 gap-1 text-sm sm:grid-cols-2">
              {result.excluded.map((x) => (
                <li key={x.product.id}>
                  <span className="font-semibold">{x.product.nameAr}</span> —{" "}
                  <span className="text-taupe">{x.why}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}
    </div>
  );
}
