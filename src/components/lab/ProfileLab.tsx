"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, btn, Notice, PageHeader, Section, Stat, VaultGate } from "@/components/ui/kit";
import { LAB_BACK, MaybeMoney } from "./shared";
import { KIT } from "@/lib/finance-engine/fixtures";
import { riskProfile } from "@/lib/finance-engine/lab";
import { localizeDigits } from "@/lib/format/numbers";
import { BAND_AR } from "@/lib/lab/assumptions";
import { usePrefs } from "@/lib/prefs/store";
import { resetVault, updateVault } from "@/lib/vault/store";
import { useOverview } from "@/lib/vault/useOverview";

const QUESTIONS = KIT.behavioralRiskQuestions;
const IDS = QUESTIONS.map((q) => q.id);

export function ProfileLab() {
  const v = useOverview();
  const { numerals } = usePrefs();
  const [draft, setDraft] = useState<Record<string, number> | null>(null);
  const [saved, setSaved] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  // Static header renders on the server, so it paints before the vault opens (LCP).
  const header = (
    <PageHeader
      title="شخصيتي المالية"
      term="Risk & Capacity Profile"
      back={LAB_BACK}
      glossary="المخاطرة"
      intro="راحتكِ النفسية مع تقلّب السوق، وقدرتكِ الفعلية على التحمّل — ونعتمد دائماً الأحوط بينهما."
    />
  );
  if (v.status !== "ready")
    return (
      <div className="flex flex-col gap-6">
        {header}
        <VaultGate loading={v.status === "loading"}>{null}</VaultGate>
      </div>
    );

  const { doc, overview: o } = v;
  const scores = draft ?? doc.personality;
  const nearestFixed = o.dreams
    .filter((d) => !d.dream.postponable && d.reservedActual < d.dream.target)
    .map((d) => d.monthsLeft)
    .sort((a, b) => a - b)[0];
  const rp = riskProfile(scores, IDS, {
    emergencyFull: o.emergencyFull,
    nearestFixedDreamMonths: nearestFixed ?? null,
  });
  const n = (x: number | string) => localizeDigits(String(x), numerals);
  const dirty = draft !== null;
  const p = doc.profile;

  return (
    <div className="flex flex-col gap-6">
      {header}

      <Section title="النتيجة">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Stat label="راحتي النفسية">
            {rp.comfortBand ? BAND_AR[rp.comfortBand] : "لم تكتمل الإجابات"}
          </Stat>
          <Stat label="قدرتي الفعلية">{BAND_AR[rp.capacityBand]}</Stat>
          <Stat label="النمط المعتمد" tone="verified">
            <span className="text-lg font-bold">{BAND_AR[rp.effective]}</span>
          </Stat>
        </div>
        {rp.reasons.length > 0 && (
          <ul className="mt-4 flex list-disc flex-col gap-1 ps-5 text-sm text-taupe">
            {rp.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-taupe">
          أجبتِ عن {n(rp.answered)} من {n(IDS.length)} • لا نحدد المخاطرة حسب العمر.
        </p>
      </Section>

      <Section title="الأبعاد السبعة">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!draft) return;
            await updateVault(v.id, (d) => ({ ...d, personality: draft }));
            setDraft(null);
            setSaved(true);
          }}
          className="flex flex-col gap-4"
        >
          {QUESTIONS.map((q) => (
            <fieldset key={q.id} className="rounded-xl border border-hairline p-4">
              <legend className="px-1 text-sm font-bold">
                <span className="text-rosewood">{q.dimensionAr}</span> • {q.questionAr}
              </legend>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-xs text-taupe">مرتاحة</span>
                {[1, 2, 3, 4, 5].map((x) => (
                  <label
                    key={x}
                    className={`tap grid cursor-pointer place-items-center rounded-full border text-sm font-semibold ${scores[q.id] === x ? "border-plum bg-plum text-white" : "border-hairline bg-input text-ink"}`}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      value={x}
                      checked={scores[q.id] === x}
                      onChange={() => {
                        setSaved(false);
                        setDraft({ ...scores, [q.id]: x });
                      }}
                      className="sr-only"
                    />
                    <span className="num">{n(x)}</span>
                  </label>
                ))}
                <span className="text-xs text-taupe">{q.maxLabelAr}</span>
              </div>
            </fieldset>
          ))}
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={btn.primary} disabled={!dirty}>
              حفظ إجاباتي
            </button>
            {dirty && (
              <button type="button" className={btn.ghost} onClick={() => setDraft(null)}>
                تراجع
              </button>
            )}
            {saved && (
              <p role="status" className="text-sm font-semibold text-emerald">
                حُفظت إجاباتكِ.
              </p>
            )}
          </div>
        </form>
      </Section>

      <Section title="بياناتي الأساسية">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Stat label="النقد المؤكد">
            <MaybeMoney value={p.confirmedCash} size="sm" />
          </Stat>
          <Stat label="الدخل الشهري">
            <MaybeMoney value={p.monthlyIncome} size="sm" />
          </Stat>
          <Stat label="الادخار الشهري">
            <MaybeMoney value={p.monthlySavings} size="sm" />
          </Stat>
          <Stat label="أشهر الأمان">
            {p.emergencyMonths === null ? "غير مُدخل بعد" : n(p.emergencyMonths)}
          </Stat>
          <Stat label="الاستثمارات">
            <MaybeMoney value={p.investments} size="sm" />
          </Stat>
          <Stat label="الديون">
            <MaybeMoney value={p.debt} size="sm" />
          </Stat>
        </div>
        <div className="mt-4">
          {v.id === "personal" ? (
            <Link href="/start" className={btn.secondary}>
              تعديل بياناتي خطوة بخطوة
            </Link>
          ) : (
            <Notice tone="whisper" title="هذه بيانات «سارة» الخيالية">
              بياناتكِ الحقيقية تُعدَّل في مساحتكِ الخاصة من «خطوات البداية».
            </Notice>
          )}
        </div>
      </Section>

      <Section title="منطقة الحذر">
        <p className="mb-3 text-sm text-taupe">
          {v.id === "demo"
            ? "إعادة التجربة الخيالية إلى حالتها الأصلية."
            : "مسح كل ما في خزنتكِ الخاصة على هذا الجهاز. لا يمكن التراجع — صدّري نسخة احتياطية أولاً."}
        </p>
        {!confirmReset ? (
          <button type="button" className={btn.danger} onClick={() => setConfirmReset(true)}>
            {v.id === "demo" ? "إعادة ضبط التجربة" : "مسح خزنتي"}
          </button>
        ) : (
          <div role="alertdialog" aria-label="تأكيد المسح" className="flex flex-col gap-3">
            <Badge tone="risk">متأكدة؟ سيُحذف كل شيء في هذه المساحة.</Badge>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className={btn.danger}
                onClick={async () => {
                  await resetVault(v.id);
                  setConfirmReset(false);
                  setDraft(null);
                }}
              >
                نعم، امسحي
              </button>
              <button type="button" className={btn.ghost} onClick={() => setConfirmReset(false)}>
                إلغاء
              </button>
              {v.id === "personal" && (
                <Link href="/lab/bridge" className={btn.secondary}>
                  نسخة احتياطية أولاً
                </Link>
              )}
            </div>
          </div>
        )}
      </Section>
    </div>
  );
}
