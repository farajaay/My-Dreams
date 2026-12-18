"use client";

import { useState } from "react";
import { ErrorSummary, Field, SelectField, parseAll } from "@/components/ui/form";
import { Notice, PageHeader, Section, Stat } from "@/components/ui/kit";
import { Money } from "@/components/ui/Money";
import { ZERO } from "@/lib/finance-engine/money";
import {
  operatingPnL,
  photoUpgrade,
  type PhotoUpgradeResult,
} from "@/lib/finance-engine/photography";
import { monthsAr } from "@/lib/format/date";
import { formatInteger, formatPercent } from "@/lib/format/numbers";
import { usePrefs } from "@/lib/prefs/store";

const SPEC = {
  newPrice: "money",
  oldSale: "money",
  lifeMonths: "int",
  finalValue: "money",
  financeCost: "money",
  monthlyCosts: "money",
  sessionPrice: "money",
  sessionVariableCost: "money",
  bookingsConservative: "int",
  bookingsOptimistic: "int",
  altAnnualReturn: "pct",
  monthlyRent: "money",
  usedPrice: "money",
} as const;
type K = keyof typeof SPEC;
const LABELS: Record<K, string> = {
  newPrice: "سعر المعدات الجديدة",
  oldSale: "بيع معداتي الحالية",
  lifeMonths: "عمرها المتوقع بالأشهر",
  finalValue: "قيمتها في نهاية العمر",
  financeCost: "تكلفة التقسيط إن وُجدت",
  monthlyCosts: "تكاليف شهرية ثابتة",
  sessionPrice: "سعر الجلسة",
  sessionVariableCost: "تكلفة متغيرة لكل جلسة",
  bookingsConservative: "جلسات شهرياً (متحفظ)",
  bookingsOptimistic: "جلسات شهرياً (متفائل)",
  altAnnualReturn: "عائد البديل السنوي",
  monthlyRent: "إيجار المعدات شهرياً",
  usedPrice: "سعر نسخة مستعملة",
};
const BUSINESS_ONLY: K[] = [
  "sessionPrice",
  "sessionVariableCost",
  "bookingsConservative",
  "bookingsOptimistic",
];
const SCENARIO_AR = { joy: "للمتعة فقط", conservative: "متحفظ", optimistic: "متفائل" } as const;
const ADVICE_AR: Record<PhotoUpgradeResult["advice"], string> = {
  use_enjoyment_wallet:
    "شراء للمتعة: موّليه من صندوق دلعي أو حلم مستقل، لا من الطوارئ أو الاستثمار.",
  rent_or_wait: "حتى السيناريو المتحفظ لا يغطي التكلفة: جرّبي الإيجار أو انتظري حتى تثبت الحجوزات.",
  lock_old_sale_first: "الأرقام مقبولة متحفظاً: ثبّتي بيع معداتكِ الحالية أولاً ثم اشتري.",
  compare_warranty: "الأرقام مقبولة متحفظاً: قارني الضمان وخدمة ما بعد البيع قبل الشراء.",
};

export function PhotoTool() {
  const { numerals } = usePrefs();
  const [use, setUse] = useState<"joy" | "business">("business");
  const [v, setV] = useState<Record<K, string>>({
    newPrice: "",
    oldSale: "",
    lifeMonths: "36",
    finalValue: "",
    financeCost: "",
    monthlyCosts: "",
    sessionPrice: "",
    sessionVariableCost: "",
    bookingsConservative: "2",
    bookingsOptimistic: "5",
    altAnnualReturn: "5.5",
    monthlyRent: "",
    usedPrice: "",
  });
  const r = parseAll(SPEC, v);
  const d = r.data;
  const ok =
    r.valid && d.newPrice !== null && d.newPrice > 0n && d.lifeMonths !== null && d.lifeMonths > 0;
  const res = ok
    ? photoUpgrade({
        use,
        newPrice: d.newPrice!,
        oldSale: d.oldSale ?? ZERO,
        lifeMonths: d.lifeMonths!,
        finalValue: d.finalValue ?? ZERO,
        financeCost: d.financeCost ?? ZERO,
        monthlyCosts: d.monthlyCosts ?? ZERO,
        sessionPrice: d.sessionPrice ?? ZERO,
        sessionVariableCost: d.sessionVariableCost ?? ZERO,
        bookingsConservative: d.bookingsConservative ?? 0,
        bookingsOptimistic: d.bookingsOptimistic ?? 0,
        altAnnualReturn: d.altAnnualReturn ?? "0",
        monthlyRent: d.monthlyRent ?? ZERO,
        usedPrice: d.usedPrice ?? ZERO,
      })
    : null;
  const pnl =
    res && use === "business"
      ? operatingPnL({
          sessionsPerMonth: d.bookingsConservative ?? 0,
          sessionPrice: d.sessionPrice ?? ZERO,
          variableCostPerSession: d.sessionVariableCost ?? ZERO,
          fixedMonthly: d.monthlyCosts ?? ZERO,
        })
      : null;
  const keys = (Object.keys(SPEC) as K[]).filter(
    (k) => use === "business" || !BUSINESS_ONLY.includes(k),
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        glossary="التعادل"
        title="استثماري في التصوير"
        term="Photography Upgrade ROI"
        back={{ href: "/dreams", label: "أحلامي وقراراتي" }}
        intro="هل الترقية متعة تستحقها، أم مشروع يعيد ثمنه؟ نحسبها بسيناريو متحفظ قبل المتفائل."
      />
      <Section title="المدخلات">
        <div className="mb-4 max-w-xs">
          <SelectField
            label="الغرض من الشراء"
            value={use}
            onChange={setUse}
            options={[
              { value: "business", label: "عمل وجلسات مدفوعة" },
              { value: "joy", label: "هواية ومتعة" },
            ]}
          />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {keys.map((k) => (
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
      {res && (
        <>
          <Notice
            tone={res.advice === "rent_or_wait" ? "risk" : "calm"}
            role="status"
            title="خلاصة القرار"
          >
            {ADVICE_AR[res.advice]}
          </Notice>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="تكلفة الترقية الصافية">
              <Money value={res.upgradeCost} size="md" />
            </Stat>
            <Stat label="لو استثمرتِ المبلغ بدلاً منها">
              <Money value={res.alternativeValue} size="md" />
            </Stat>
            <Stat label="إيجار طوال العمر">
              <Money value={res.rentTotal} size="md" />
            </Stat>
            <Stat label="فرق المستعمل عن بيع الحالية">
              <Money value={res.usedNet} size="md" />
            </Stat>
            {use === "business" && (
              <>
                <Stat label="ربح الجلسة الواحدة">
                  <Money value={res.contributionPerSession} size="md" />
                </Stat>
                <Stat label="جلسات التعادل طوال العمر">
                  {res.breakEvenSessions === null
                    ? "لا ربح للجلسة"
                    : formatInteger(res.breakEvenSessions, numerals)}
                </Stat>
              </>
            )}
          </div>
          <Section title="السيناريوهات">
            <div
              className="relative overflow-x-auto rounded-lg"
              role="region"
              tabIndex={0}
              aria-label="جدول السيناريوهات"
            >
              <table className="w-full min-w-[34rem] text-sm" data-testid="photo-scenarios">
                <thead className="text-taupe">
                  <tr className="border-b border-hairline text-start">
                    <th className="py-2 pe-4 text-start whitespace-nowrap">السيناريو</th>
                    <th className="py-2 pe-4 text-start whitespace-nowrap">جلسات/شهر</th>
                    <th className="py-2 pe-4 text-start whitespace-nowrap">صافي شهري</th>
                    <th className="py-2 pe-4 text-start whitespace-nowrap">استرداد</th>
                    <th className="py-2 pe-4 text-start whitespace-nowrap">العائد</th>
                    <th className="py-2 pe-4 text-start whitespace-nowrap">
                      القيمة الحالية الصافية
                    </th>
                    <th className="py-2 pe-4 text-start whitespace-nowrap">مقابل البديل</th>
                  </tr>
                </thead>
                <tbody>
                  {res.scenarios
                    .filter((s) => use === "business" || s.id === "joy")
                    .map((s) => (
                      <tr key={s.id} className="border-b border-hairline/60">
                        <td className="py-2 pe-4 whitespace-nowrap font-semibold">
                          {SCENARIO_AR[s.id]}
                        </td>
                        <td className="py-2 pe-4 whitespace-nowrap">
                          {formatInteger(s.sessionsPerMonth, numerals)}
                        </td>
                        <td className="py-2 pe-4 whitespace-nowrap">
                          <Money value={s.monthlyNet} size="sm" />
                        </td>
                        <td className="py-2 pe-4 whitespace-nowrap">
                          {s.paybackMonths === null
                            ? "لا يسترد"
                            : monthsAr(s.paybackMonths, numerals)}
                        </td>
                        <td className="py-2 pe-4 whitespace-nowrap">
                          {s.roi === null ? "—" : formatPercent(s.roi, numerals)}
                        </td>
                        <td className="py-2 pe-4 whitespace-nowrap">
                          <Money value={s.npv} size="sm" />
                        </td>
                        <td className="py-2 pe-4 whitespace-nowrap">
                          <Money value={s.vsAlternative} size="sm" />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </Section>
          {pnl && (
            <Section title="أرباح وخسائر شهرية (متحفظ)">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                <Stat label="الإيراد">
                  <Money value={pnl.revenue} size="md" />
                </Stat>
                <Stat label="تكاليف متغيرة">
                  <Money value={pnl.variableCosts} size="md" />
                </Stat>
                <Stat label="تكاليف ثابتة">
                  <Money value={pnl.fixedCosts} size="md" />
                </Stat>
                <Stat label="صافي الربح" tone={pnl.netProfit < 0n ? "risk" : "verified"}>
                  <Money value={pnl.netProfit} size="md" />
                </Stat>
                <Stat label="هامش الربح">
                  {pnl.margin === null ? "—" : formatPercent(pnl.margin, numerals)}
                </Stat>
              </div>
            </Section>
          )}
        </>
      )}
    </div>
  );
}
