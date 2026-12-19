"use client";

import { useState } from "react";
import { ErrorSummary, Field, parseAll } from "@/components/ui/form";
import { Notice, PageHeader, Section, Stat, VaultGate } from "@/components/ui/kit";
import { Money } from "@/components/ui/Money";
import { incomePlan } from "@/lib/finance-engine/lab";
import { ZERO } from "@/lib/finance-engine/money";
import { monthsAr } from "@/lib/format/date";
import { moneyToInput } from "@/lib/format/parse";
import { D, type DecInput } from "@/lib/finance-engine/decimal";
import { usePrefs } from "@/lib/prefs/store";
import { useOverview } from "@/lib/vault/useOverview";
import { AssumptionTag, LAB_BACK, Pct } from "./shared";

const SPEC = {
  target: "money",
  ret: "pct",
  inflation: "pct",
  invested: "money",
  monthly: "money",
  years: "int",
} as const;
const LABELS = {
  target: "الدخل الشهري الذي أريده (بريالات اليوم)",
  ret: "العائد السنوي المفترض",
  inflation: "التضخم السنوي المفترض",
  invested: "المستثمر حالياً",
  monthly: "إضافتي الشهرية",
  years: "كم سنة يستمر الدخل؟",
};
const pctIn = (x: DecInput) => String(new D(x).times(100).toNumber());

export function IncomeLab() {
  const v = useOverview();
  const { numerals } = usePrefs();
  const [edit, setEdit] = useState<Partial<Record<keyof typeof SPEC, string>>>({});
  // Static header renders on the server, so it paints before the vault opens (LCP).
  const header = (
    <PageHeader
      title="راتبي من استثماراتي"
      term="Income & FI Lab"
      back={LAB_BACK}
      glossary="الاستقلال المالي"
      intro="كم أحتاج من رأس مال ليصرف لي دخلاً شهرياً ثابتاً بقيمة اليوم، وكم يغطي ما عندي الآن؟"
    />
  );
  if (v.status !== "ready")
    return (
      <div className="flex flex-col gap-6">
        {header}
        <VaultGate loading={v.status === "loading"}>{null}</VaultGate>
      </div>
    );
  const p = v.doc.profile;
  const vals: Record<keyof typeof SPEC, string> = {
    target: "",
    ret: pctIn(p.assumedAnnualReturn),
    inflation: pctIn(p.annualInflation),
    invested: moneyToInput(v.overview.invested),
    monthly: moneyToInput(p.monthlySavings),
    years: "30",
    ...edit,
  };
  const r = parseAll(SPEC, vals);
  const d = r.data;
  const yearsOk = d.years === null || (d.years >= 5 && d.years <= 50);
  const errors = { ...r.errors, ...(yearsOk ? {} : { years: "بين ٥ و٥٠ سنة" }) };
  const ok =
    r.valid &&
    yearsOk &&
    d.target !== null &&
    d.target > 0n &&
    d.ret !== null &&
    d.inflation !== null;
  const plan = ok
    ? incomePlan({
        targetMonthly: d.target!,
        assumedAnnualReturn: d.ret!,
        inflation: d.inflation!,
        currentInvested: d.invested ?? ZERO,
        monthlyContribution: d.monthly ?? ZERO,
        years: d.years ?? 30,
      })
    : null;

  return (
    <div className="flex flex-col gap-6">
      {header}
      <Section title="المدخلات">
        <p className="mb-3 flex flex-wrap items-center gap-2 text-sm text-taupe">
          <AssumptionTag /> العائد والتضخم افتراضاتكِ أنتِ؛ نحسب بالعائد الحقيقي (بعد التضخم).
        </p>
        <ErrorSummary errors={errors} labels={LABELS} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(Object.keys(SPEC) as (keyof typeof SPEC)[]).map((k) => (
            <Field
              key={k}
              kind={SPEC[k]}
              label={LABELS[k]}
              value={vals[k]}
              required={k === "target"}
              suffix={k === "years" ? "سنة" : undefined}
              onChange={(x) => setEdit((s) => ({ ...s, [k]: x }))}
              error={errors[k]}
            />
          ))}
        </div>
      </Section>
      {plan ? (
        <Section title="النتيجة">
          {plan.unrealistic && (
            <Notice tone="risk" title="عائد غير واقعي">
              العائد المفترض أعلى من ١٢٪ سنوياً. لا نبني خطة على هذا — خفّضيه إلى رقم محافظ.
            </Notice>
          )}
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Stat label="رأس المال المطلوب">
              <Money value={plan.requiredCapital} size="md" />
            </Stat>
            <Stat label="ما يصرفه رصيدي الحالي شهرياً">
              <Money value={plan.sustainableNow} size="md" />
            </Stat>
            <Stat label="نسبة التغطية اليوم">
              <Pct value={plan.coverage} />
            </Stat>
            <Stat label="العائد الحقيقي المستخدم">
              <Pct value={plan.real} digits={2} />
            </Stat>
            <Stat label="متى أصل؟" tone={plan.monthsToGoal === null ? "attention" : undefined}>
              {plan.monthsToGoal === null
                ? "لا يتحقق خلال ٦٠ سنة بهذه المدخلات"
                : plan.monthsToGoal === 0
                  ? "وصلتِ بالفعل"
                  : `بعد ${monthsAr(plan.monthsToGoal, numerals)}`}
            </Stat>
            <Stat label="يستمر طوال المدة؟" tone={plan.lastsFullTerm ? "verified" : "attention"}>
              {plan.lastsFullTerm ? "نعم، بهذه الافتراضات" : "لا — يُستنزف قبل النهاية"}
            </Stat>
          </div>
          <p className="mt-3 text-xs text-taupe">
            العوائد الفعلية تتذبذب وقد تكون أقل. هذا حساب تعليمي بريالات اليوم، وليس وعداً بدخل.
          </p>
        </Section>
      ) : (
        <Notice tone="whisper" title="ابدئي بالدخل الذي تحلمين به">
          اكتبي الدخل الشهري المستهدف لنحسب رأس المال اللازم.
        </Notice>
      )}
    </div>
  );
}
