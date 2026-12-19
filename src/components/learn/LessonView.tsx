"use client";

import Link from "next/link";
import { useState } from "react";
import { Field } from "@/components/ui/form";
import { btn, Notice, PageHeader, Section, VaultGate } from "@/components/ui/kit";
import { D } from "@/lib/finance-engine/decimal";
import { formatDateAr, todayRiyadh } from "@/lib/format/date";
import { localizeDigits, normalizeDigits } from "@/lib/format/numbers";
import { LESSONS, lessonById } from "@/lib/learn/content";
import { usePrefs } from "@/lib/prefs/store";
import { setProgress } from "@/lib/vault/learning";
import { useVault } from "@/lib/vault/store";

function calc(input: string, op: string, factor: number): string | null {
  const t = normalizeDigits(input).replace(/[,\s]/g, "");
  if (!/^-?\d+(\.\d+)?$/.test(t)) return null;
  const x = new D(t);
  const f = new D(factor);
  const r =
    op === "+"
      ? x.plus(f)
      : op === "-"
        ? x.minus(f)
        : op === "*"
          ? x.times(f)
          : f.isZero()
            ? null
            : x.div(f);
  return r === null ? null : r.toDecimalPlaces(2).toString();
}

export function LessonView({ id }: { id: string }) {
  const l = lessonById(id)!;
  const { entry, id: vaultId } = useVault();
  const { numerals, mode } = usePrefs();
  const [input, setInput] = useState(String(l.interactiveCalc.defaultInput));
  const i = LESSONS.findIndex((x) => x.id === id);
  const prev = LESSONS[i - 1];
  const next = LESSONS[i + 1];
  const ic = l.interactiveCalc;
  const result = calc(input, ic.operator, ic.factor);
  const opAr = { "+": "+", "-": "−", "*": "×", "/": "÷" }[ic.operator] ?? ic.operator;
  // Static header renders on the server, so it paints before the vault opens (LCP).
  const header = (
    <PageHeader
      title={l.titleAr}
      term={mode === "deep" ? l.titleEn : undefined}
      back={{ href: "/learn/academy", label: "أكاديميتي المالية" }}
      intro={`${l.chapterTitleAr} • الدرس ${localizeDigits(String(l.order), numerals)} • ${localizeDigits(String(l.estimatedMinutes), numerals)} دقائق`}
    />
  );
  if (entry.status !== "ready")
    return (
      <article className="flex flex-col gap-6">
        {header}
        <VaultGate loading={entry.status === "loading"}>{null}</VaultGate>
      </article>
    );
  const doneOn = entry.doc.learning.lessons[l.id];

  return (
    <article className="flex flex-col gap-6">
      {header}
      <Section title="ببساطة">
        <p className="text-lg">{l.simpleExplanationAr}</p>
        <p className="mt-2 text-taupe">تشبيه: {l.analogyAr}</p>
      </Section>
      <Section title="مثال بالريال">
        <p className="num">{localizeDigits(l.sarExampleAr.replace(/ \* /g, " × "), numerals)}</p>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <Field
            kind="text"
            label={ic.formulaLabelAr}
            value={input}
            onChange={setInput}
            className="max-w-48"
          />
          <p className="num pb-3 text-lg" aria-live="polite">
            {opAr} {localizeDigits(String(ic.factor), numerals)} ={" "}
            <strong className="text-plum">
              {result === null ? "—" : localizeDigits(result, numerals)}
            </strong>{" "}
            {ic.unitAr}
          </p>
        </div>
      </Section>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Notice tone="verified" title="تمرين عملي">
          {l.practicalExerciseAr}
        </Notice>
        <Notice tone="attention" title="خطأ شائع">
          {l.commonMistakeAr}
        </Notice>
      </div>
      <Section title="اختبري فهمكِ">
        <ol className="flex flex-col gap-2">
          {l.quiz.map((q) => (
            <li key={q.questionAr}>
              <details className="rounded-xl border border-hairline p-3">
                <summary className="tap cursor-pointer font-semibold">{q.questionAr}</summary>
                <p className="mt-2 text-sm">{q.answerAndExplanationAr}</p>
              </details>
            </li>
          ))}
        </ol>
      </Section>
      <div className="flex flex-wrap items-center gap-3">
        {doneOn ? (
          <>
            <span className="text-emerald">أكملتِه في {formatDateAr(doneOn, numerals)} ✓</span>
            <button
              type="button"
              className={btn.ghost}
              onClick={() => void setProgress(vaultId, "lessons", l.id, null)}
            >
              إلغاء الإكمال
            </button>
          </>
        ) : (
          <button
            type="button"
            className={btn.primary}
            onClick={() => void setProgress(vaultId, "lessons", l.id, todayRiyadh())}
          >
            أكملتُ الدرس
          </button>
        )}
      </div>
      <nav
        aria-label="تنقل الدروس"
        className="flex flex-wrap justify-between gap-3 border-t border-hairline pt-4"
      >
        {prev ? (
          <Link className={btn.ghost} href={`/learn/academy/${prev.id}`}>
            → {prev.titleAr}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link className={btn.secondary} href={`/learn/academy/${next.id}`}>
            {next.titleAr} ←
          </Link>
        ) : (
          <Link className={btn.secondary} href="/learn/academy">
            العودة للأكاديمية
          </Link>
        )}
      </nav>
    </article>
  );
}
