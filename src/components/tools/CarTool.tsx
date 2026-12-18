"use client";

import { useState } from "react";
import { ErrorSummary, Field, parseAll } from "@/components/ui/form";
import { Notice, PageHeader, Section, Stat } from "@/components/ui/kit";
import { Money } from "@/components/ui/Money";
import { planCar } from "@/lib/finance-engine/car";
import { ZERO } from "@/lib/finance-engine/money";
import { monthsAr } from "@/lib/format/date";
import { formatPercent } from "@/lib/format/numbers";
import { usePrefs } from "@/lib/prefs/store";

const SPEC = {
  price: "money",
  inflation: "pct",
  saved: "money",
  monthly: "money",
  insurance: "money",
  registration: "money",
  maintenance: "money",
  tires: "money",
  fuel: "money",
  warranty: "money",
  resale3y: "money",
  resale5y: "money",
  financingTotal: "money",
} as const;
const LABELS: Record<keyof typeof SPEC, string> = {
  price: "سعر السيارة اليوم",
  inflation: "تضخم سنوي لسعرها",
  saved: "مدّخر لها الآن",
  monthly: "ادخار شهري لها",
  insurance: "تأمين سنوي",
  registration: "تسجيل وفحص سنوي",
  maintenance: "صيانة سنوية",
  tires: "إطارات سنوياً",
  fuel: "وقود أو شحن سنوي",
  warranty: "ضمان إضافي سنوي",
  resale3y: "سعر البيع بعد ٣ سنوات",
  resale5y: "سعر البيع بعد ٥ سنوات",
  financingTotal: "إجمالي عرض التمويل مع الدفعة",
};

export function CarTool() {
  const { numerals } = usePrefs();
  const [v, setV] = useState<Record<keyof typeof SPEC, string>>({
    price: "",
    inflation: "3",
    saved: "",
    monthly: "",
    insurance: "",
    registration: "",
    maintenance: "",
    tires: "",
    fuel: "",
    warranty: "",
    resale3y: "",
    resale5y: "",
    financingTotal: "",
  });
  const r = parseAll(SPEC, v);
  const d = r.data;
  const ok = r.valid && d.price !== null && d.price > 0n;
  const c = ok
    ? planCar({
        price: d.price!,
        annualInflation: d.inflation ?? "0",
        saved: d.saved ?? ZERO,
        monthly: d.monthly ?? ZERO,
        insurance: d.insurance ?? ZERO,
        registration: d.registration ?? ZERO,
        maintenance: d.maintenance ?? ZERO,
        tires: d.tires ?? ZERO,
        fuel: d.fuel ?? ZERO,
        warranty: d.warranty ?? ZERO,
        resale3y: d.resale3y ?? ZERO,
        resale5y: d.resale5y ?? ZERO,
        financingTotal: d.financingTotal ?? ZERO,
      })
    : null;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="سيارتي الفاخرة"
        term="2-Year Car Planner & TCO"
        back={{ href: "/dreams", label: "أحلامي وقراراتي" }}
        intro="خطة سنتين بلا رهان على السوق، والتكلفة الحقيقية للتملك على ٣ و٥ سنوات."
      />
      <Section title="المدخلات">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {(Object.keys(SPEC) as (keyof typeof SPEC)[]).map((k) => (
            <Field
              key={k}
              kind={SPEC[k]}
              label={LABELS[k]}
              value={v[k]}
              onChange={(x) => setV((s) => ({ ...s, [k]: x }))}
              error={r.errors[k]}
            />
          ))}
        </div>
      </Section>
      <ErrorSummary errors={r.errors} labels={LABELS} />
      {c && (
        <>
          {c.gap > 0n ? (
            <Notice tone="risk" role="status">
              لا تكفي الخطة النقدية خلال سنتين: الفجوة <Money value={c.gap} size="sm" />. سدّها
              بالاستثمار يحتاج عائداً سنوياً قدره{" "}
              {c.requiredAnnualReturn
                ? formatPercent(c.requiredAnnualReturn, numerals)
                : "غير ممكن"}{" "}
              — وهذا رهان غير مناسب لموعد ثابت. مدّدي المدة أو اختاري سعراً أقل.
            </Notice>
          ) : (
            <Notice tone="verified" role="status">
              خطتكِ النقدية تغطي السعر المتوقع بعد سنتين ✓ — راجعي تكاليف التشغيل قبل القرار.
            </Notice>
          )}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="السعر المتوقع بعد سنتين">
              <Money value={c.futurePrice} size="md" />
            </Stat>
            <Stat label="نقدكِ عند الموعد">
              <Money value={c.cashAtDeadline} size="md" />
            </Stat>
            <Stat label="ادخار شهري مطلوب">
              <Money value={c.requiredMonthly} size="md" />
            </Stat>
            <Stat label="ميزانية اليوم المكافئة">
              <Money value={c.todayEquivalentBudget} size="md" />
            </Stat>
            <Stat label="تشغيل شهري">
              <Money value={c.monthlyRunning} size="md" />
            </Stat>
            <Stat label="تكلفة ٣ سنوات">
              <Money value={c.tco3y} size="md" />
            </Stat>
            <Stat label="تكلفة ٥ سنوات">
              <Money value={c.tco5y} size="md" />
            </Stat>
            <Stat label="انخفاض القيمة خلال ٥ سنوات">
              <Money value={c.depreciation5y} size="md" />
            </Stat>
            <Stat label="فرق التمويل عن النقد">
              {c.financingExtra === null ? (
                "اطلبي العرض"
              ) : (
                <Money value={c.financingExtra} size="md" />
              )}
            </Stat>
            <Stat label="المدة بسعر ثابت">
              {c.monthsAtFixedPrice === null
                ? "لا ادخار"
                : monthsAr(c.monthsAtFixedPrice, numerals)}
            </Stat>
          </div>
          <Section title="مسار الادخار">
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {c.milestones.map((m) => (
                <li key={m.month} className="rounded-xl bg-calc p-3 text-sm">
                  <p className="font-bold">بعد {monthsAr(m.month, numerals)}</p>
                  <p>
                    مدّخر: <Money value={m.saved} size="sm" />
                  </p>
                  <p className="text-taupe">
                    متبقٍ: <Money value={m.remaining} size="sm" />
                  </p>
                </li>
              ))}
            </ul>
          </Section>
        </>
      )}
    </div>
  );
}
