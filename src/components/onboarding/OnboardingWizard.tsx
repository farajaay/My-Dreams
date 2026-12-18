"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { DreamForm } from "@/components/dreams/DreamForm";
import { ErrorSummary, Field, parseAll, SelectField } from "@/components/ui/form";
import { btn, Notice, PageHeader, Stat, VaultGate } from "@/components/ui/kit";
import { Money } from "@/components/ui/Money";
import { KIT } from "@/lib/finance-engine/fixtures";
import { ZERO } from "@/lib/finance-engine/money";
import { buildOverview } from "@/lib/finance-engine/overview";
import { todayRiyadh } from "@/lib/format/date";
import { localizeDigits } from "@/lib/format/numbers";
import { moneyToInput } from "@/lib/format/parse";
import { setPrefs, usePrefs } from "@/lib/prefs/store";
import type { VaultDoc } from "@/lib/vault/model";
import { updateVault, useVault } from "@/lib/vault/store";

const STEPS = [
  "أموالي اليوم",
  "مصاريفي والأمان",
  "صندوق دلعي",
  "أول حلم",
  "شخصيتي المالية",
  "مراجعة وتفعيل",
];

export function OnboardingWizard() {
  const { id, entry } = useVault();
  const { numerals } = usePrefs();
  if (id === "demo") {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="خطوات البداية" />
        <Notice tone="whisper" title="هذه الخطوات لمساحتكِ الخاصة">
          أنتِ الآن في التجربة الخيالية. الخطوات الخمس تُحفظ في خزنتكِ الخاصة فقط.
          <div className="mt-3">
            <button
              type="button"
              className={btn.primary}
              onClick={() => setPrefs({ vault: "personal" })}
            >
              انتقلي إلى مساحتي الخاصة
            </button>
          </div>
        </Notice>
      </div>
    );
  }
  if (entry.status !== "ready") return <VaultGate loading>{null}</VaultGate>;
  return <Wizard doc={entry.doc} numerals={numerals} />;
}

function Wizard({ doc, numerals }: { doc: VaultDoc; numerals: "arab" | "latn" }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [step, setStep] = useState(Math.min(Math.max(doc.onboarding.step, 1), 6));
  const save = async (fn: (d: VaultDoc) => VaultDoc, next: number) => {
    await updateVault("personal", (d) => ({
      ...fn(d),
      onboarding: { ...d.onboarding, step: next },
    }));
    setStep(next);
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="خطوات البداية الهادئة"
        intro="خمس خطوات، وبإمكانكِ ترك أي رقم فارغاً — سيظهر «غير مُدخل بعد» حتى تكمليه."
      />
      <ol className="grid grid-cols-3 gap-2 sm:grid-cols-6" aria-label="الخطوات">
        {STEPS.map((s, i) => (
          <li
            key={s}
            aria-current={step === i + 1 ? "step" : undefined}
            className={`rounded-xl border px-2 py-2 text-center text-xs font-semibold ${step === i + 1 ? "border-champagne bg-petal text-plum" : step > i + 1 ? "border-emerald/20 bg-sage text-emerald" : "border-hairline bg-silk text-taupe"}`}
          >
            {i + 1 !== step &&
            (doc.onboarding.completedAt !== null || i + 1 <= doc.onboarding.step) ? (
              <button
                type="button"
                onClick={() => setStep(i + 1)}
                className="w-full underline-offset-4 hover:underline"
              >
                <span className="num">{localizeDigits(String(i + 1), numerals)}</span> • {s}
              </button>
            ) : (
              <>
                <span className="num">{localizeDigits(String(i + 1), numerals)}</span> • {s}
              </>
            )}
          </li>
        ))}
      </ol>
      <AnimatePresence mode="wait">
        <motion.section
          key={step}
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          className="card p-5 sm:p-6"
          aria-label={STEPS[step - 1]}
        >
          <h2 className="mb-4 text-lg font-bold">{STEPS[step - 1]}</h2>
          {step === 1 && <StepMoney doc={doc} onNext={(fn) => save(fn, 2)} />}
          {step === 2 && (
            <StepExpenses doc={doc} onBack={() => setStep(1)} onNext={(fn) => save(fn, 3)} />
          )}
          {step === 3 && (
            <StepWallet doc={doc} onBack={() => setStep(2)} onNext={(fn) => save(fn, 4)} />
          )}
          {step === 4 && (
            <StepDream doc={doc} onBack={() => setStep(3)} onNext={(fn) => save(fn, 5)} />
          )}
          {step === 5 && (
            <StepPersonality doc={doc} onBack={() => setStep(4)} onNext={(fn) => save(fn, 6)} />
          )}
          {step === 6 && (
            <StepReview
              doc={doc}
              onBack={() => setStep(5)}
              onActivate={async () => {
                await updateVault("personal", (d) => ({
                  ...d,
                  onboarding: { step: 6, completedAt: todayRiyadh() },
                }));
                router.push("/");
              }}
            />
          )}
        </motion.section>
      </AnimatePresence>
    </div>
  );
}

type Next = (fn: (d: VaultDoc) => VaultDoc) => void;

function Nav({
  onBack,
  nextLabel = "التالي",
  disabled,
}: {
  onBack?: () => void;
  nextLabel?: string;
  disabled?: boolean;
}) {
  return (
    <div className="mt-6 flex flex-wrap gap-2">
      <button type="submit" className={btn.primary} disabled={disabled}>
        {nextLabel}
      </button>
      {onBack && (
        <button type="button" className={btn.ghost} onClick={onBack}>
          السابق
        </button>
      )}
    </div>
  );
}

const M1 = {
  openingDate: "date",
  confirmedCash: "money",
  investments: "money",
  gold: "money",
  debt: "money",
} as const;
const L1 = {
  openingDate: "تاريخ البداية",
  confirmedCash: "النقد المؤكد في حساباتي",
  investments: "استثماراتي الحالية",
  gold: "ذهبي الحالي (تقديري)",
  debt: "ديوني",
};

function StepMoney({ doc, onNext }: { doc: VaultDoc; onNext: Next }) {
  const p = doc.profile;
  const [v, setV] = useState({
    openingDate: p.openingDate ?? todayRiyadh(),
    confirmedCash: moneyToInput(p.confirmedCash),
    investments: moneyToInput(p.investments),
    gold: moneyToInput(p.gold),
    debt: moneyToInput(p.debt),
  });
  const [name, setName] = useState(p.displayName ?? "");
  const r = parseAll(M1, v);
  const set = (k: keyof typeof v) => (x: string) => setV((s) => ({ ...s, [k]: x }));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (r.valid)
          onNext((d) => ({
            ...d,
            profile: { ...d.profile, ...r.data, displayName: name.trim() || null },
          }));
      }}
    >
      <Notice tone="whisper">
        اجمعي أرصدة حساباتكِ كما تظهر اليوم. التحويل بين حساباتكِ لا يُضاف مرتين، والمبلغ المنتظر وصوله
        لا يُحسب حتى يصل فعلاً.
      </Notice>
      <ErrorSummary errors={r.errors} labels={L1} />
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          kind="text"
          label="اسمكِ (اختياري)"
          value={name}
          onChange={setName}
          placeholder="يظهر لكِ فقط"
        />
        <Field
          kind="date"
          label={L1.openingDate}
          value={v.openingDate}
          onChange={set("openingDate")}
        />
        <Field
          label={L1.confirmedCash}
          value={v.confirmedCash}
          onChange={set("confirmedCash")}
          error={r.errors.confirmedCash}
          hint="الجاري + الادخار، بعد استبعاد التحويلات المكررة."
        />
        <Field
          label={L1.investments}
          value={v.investments}
          onChange={set("investments")}
          error={r.errors.investments}
        />
        <Field label={L1.gold} value={v.gold} onChange={set("gold")} error={r.errors.gold} />
        <Field label={L1.debt} value={v.debt} onChange={set("debt")} error={r.errors.debt} />
      </div>
      <Nav disabled={!r.valid} />
    </form>
  );
}

const M2 = {
  monthlyIncome: "money",
  monthlyEssentials: "money",
  monthlyCommitments: "money",
  monthlySavings: "money",
} as const;
const L2 = {
  monthlyIncome: "دخلي الشهري الصافي",
  monthlyEssentials: "مصاريفي الأساسية الشهرية",
  monthlyCommitments: "التزامات شهرية ثابتة",
  monthlySavings: "ما أستطيع ادخاره شهرياً",
};

function StepExpenses({
  doc,
  onBack,
  onNext,
}: {
  doc: VaultDoc;
  onBack: () => void;
  onNext: Next;
}) {
  const p = doc.profile;
  const [v, setV] = useState({
    monthlyIncome: moneyToInput(p.monthlyIncome),
    monthlyEssentials: moneyToInput(p.monthlyEssentials),
    monthlyCommitments: moneyToInput(p.monthlyCommitments),
    monthlySavings: moneyToInput(p.monthlySavings),
  });
  const [months, setMonths] = useState(String(p.emergencyMonths ?? 6));
  const r = parseAll(M2, v);
  const set = (k: keyof typeof v) => (x: string) => setV((s) => ({ ...s, [k]: x }));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (r.valid)
          onNext((d) => ({
            ...d,
            profile: { ...d.profile, ...r.data, emergencyMonths: Number(months) },
          }));
      }}
    >
      <ErrorSummary errors={r.errors} labels={L2} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {(Object.keys(L2) as (keyof typeof L2)[]).map((k) => (
          <Field key={k} label={L2[k]} value={v[k]} onChange={set(k)} error={r.errors[k]} />
        ))}
        <SelectField
          label="أشهر الأمان التي أريدها"
          value={months}
          onChange={setMonths}
          options={["3", "4", "6", "9", "12"].map((m) => ({ value: m, label: `${m} أشهر` }))}
        />
      </div>
      <p className="mt-3 text-xs text-taupe">
        احتياطي الأمان = (المصاريف الأساسية + الالتزامات) × عدد الأشهر، ويُحمى قبل أي حلم أو استثمار.
      </p>
      <Nav onBack={onBack} disabled={!r.valid} />
    </form>
  );
}

function StepWallet({ doc, onBack, onNext }: { doc: VaultDoc; onBack: () => void; onNext: Next }) {
  const [v, setV] = useState({
    monthly: moneyToInput(doc.profile.monthlyEnjoyment),
    rollover: moneyToInput(doc.wallet?.openingRollover ?? null),
  });
  const r = parseAll({ monthly: "money", rollover: "money" } as const, v);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!r.valid) return;
        onNext((d) => ({
          ...d,
          profile: { ...d.profile, monthlyEnjoyment: r.data.monthly },
          wallet:
            r.data.monthly === null
              ? d.wallet
              : {
                  startMonth: todayRiyadh().slice(0, 7),
                  openingRollover: r.data.rollover ?? ZERO,
                  purchases: d.wallet?.purchases ?? [],
                },
        }));
      }}
    >
      <Notice tone="whisper">
        هذا المبلغ لمتعتكِ: قهوة، عطور، مطاعم، هدايا لنفسكِ. ما لا تصرفينه يُرحّل تلقائياً للشهر التالي،
        ولا يُستخدم أبداً لأي حلم أو استثمار.
      </Notice>
      <ErrorSummary
        errors={r.errors}
        labels={{ monthly: "مخصص الدلع الشهري", rollover: "رصيد مرحّل حالياً" }}
      />
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="مخصص الدلع الشهري"
          value={v.monthly}
          onChange={(x) => setV((s) => ({ ...s, monthly: x }))}
          error={r.errors.monthly}
        />
        <Field
          label="رصيد مرحّل حالياً (اختياري)"
          value={v.rollover}
          onChange={(x) => setV((s) => ({ ...s, rollover: x }))}
          error={r.errors.rollover}
        />
      </div>
      <Nav onBack={onBack} disabled={!r.valid} />
    </form>
  );
}

function StepDream({ doc, onBack, onNext }: { doc: VaultDoc; onBack: () => void; onNext: Next }) {
  const first = doc.dreams[0];
  return (
    <div className="flex flex-col gap-4">
      <p className="text-taupe">
        حلم واحد يكفي للبداية — سيارة، كاميرا، سفرة، أو أي شيء يهمّكِ. يمكنكِ إضافة المزيد لاحقاً.
      </p>
      <DreamForm
        initial={first}
        nextPriority={1}
        submitLabel="حفظ والمتابعة"
        onSave={(dream) =>
          onNext((d) => ({ ...d, dreams: [dream, ...d.dreams.filter((x) => x.id !== dream.id)] }))
        }
      />
      <div className="flex gap-2">
        <button type="button" className={btn.ghost} onClick={onBack}>
          السابق
        </button>
        <button type="button" className={btn.secondary} onClick={() => onNext((d) => d)}>
          تخطّي الآن
        </button>
      </div>
    </div>
  );
}

function StepPersonality({
  doc,
  onBack,
  onNext,
}: {
  doc: VaultDoc;
  onBack: () => void;
  onNext: Next;
}) {
  const [scores, setScores] = useState<Record<string, number>>(doc.personality);
  const { numerals } = usePrefs();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onNext((d) => ({ ...d, personality: scores }));
      }}
    >
      <p className="mb-4 text-sm text-taupe">
        لا إجابة صحيحة أو خاطئة. أهدافكِ القريبة وسيولتكِ تتقدّم دائماً على رغبتكِ في المخاطرة — ولا نحدد
        المخاطرة حسب العمر.
      </p>
      <div className="flex flex-col gap-5">
        {KIT.behavioralRiskQuestions.map((q) => (
          <fieldset key={q.id} className="rounded-xl border border-hairline p-4">
            <legend className="px-1 text-sm font-bold">{q.questionAr}</legend>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="text-xs text-taupe">{q.minLabelAr}</span>
              {[1, 2, 3, 4, 5].map((n) => (
                <label
                  key={n}
                  className={`tap grid cursor-pointer place-items-center rounded-full border text-sm font-semibold ${scores[q.id] === n ? "border-plum bg-plum text-white" : "border-hairline bg-input text-ink"}`}
                >
                  <input
                    type="radio"
                    name={q.id}
                    value={n}
                    checked={scores[q.id] === n}
                    onChange={() => setScores((s) => ({ ...s, [q.id]: n }))}
                    className="sr-only"
                  />
                  <span className="num">{localizeDigits(String(n), numerals)}</span>
                </label>
              ))}
              <span className="text-xs text-taupe">{q.maxLabelAr}</span>
            </div>
          </fieldset>
        ))}
      </div>
      <Nav onBack={onBack} nextLabel="حفظ والمراجعة" />
    </form>
  );
}

function StepReview({
  doc,
  onBack,
  onActivate,
}: {
  doc: VaultDoc;
  onBack: () => void;
  onActivate: () => void;
}) {
  const o = buildOverview({
    asOf: todayRiyadh(),
    profile: doc.profile,
    dreams: doc.dreams,
    wallet: doc.wallet,
  });
  const show = (h: typeof o.netWorth) =>
    h === null ? <span className="text-taupe">غير مُدخل بعد</span> : <Money value={h} size="md" />;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-taupe">راجعي المجاميع قبل التفعيل. يمكنكِ تعديل أي رقم لاحقاً.</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Stat label="ثروتي اليوم">{show(o.netWorth)}</Stat>
        <Stat label="احتياطي الأمان المطلوب">{show(o.emergencyTarget)}</Stat>
        <Stat
          label="احتياطي الأمان المتوفر"
          tone={o.emergencyFull ? "verified" : o.emergencyTarget ? "attention" : undefined}
        >
          {doc.profile.confirmedCash === null ? show(null) : show(o.emergencyHeld)}
        </Stat>
        <Stat label="صندوق دلعي المتاح">{show(o.wallet?.availableNow ?? null)}</Stat>
        <Stat label="محجوز لأحلامي">
          {show(doc.profile.confirmedCash === null ? null : o.dreamsReserved)}
        </Stat>
        <Stat label="نقد حر">{show(doc.profile.confirmedCash === null ? null : o.freeCash)}</Stat>
      </div>
      {o.dreams.some((d) => d.overCommitted > 0n) && (
        <Notice tone="attention">
          بعض حجوزات الأحلام أكبر من النقد المتبقي بعد الأمان — سنحجز المتاح فقط.
        </Notice>
      )}
      {o.missing.length > 0 && (
        <Notice tone="calm">بعض الأرقام غير مُدخلة بعد — ستظهر كذلك في لوحتكِ حتى تكمليها.</Notice>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn.primary} onClick={onActivate}>
          تفعيل مساحتي
        </button>
        <button type="button" className={btn.ghost} onClick={onBack}>
          السابق
        </button>
        <Link href="/" className={btn.ghost}>
          لاحقاً
        </Link>
      </div>
    </div>
  );
}
