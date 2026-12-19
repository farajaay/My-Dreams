"use client";

import { useState } from "react";
import { ErrorSummary, Field, parseAll } from "@/components/ui/form";
import { Notice, PageHeader, Section, Stat, VaultGate } from "@/components/ui/kit";
import { Money } from "@/components/ui/Money";
import { planGoal } from "@/lib/finance-engine/goals";
import { accelerate } from "@/lib/finance-engine/lab";
import { ZERO } from "@/lib/finance-engine/money";
import { monthsAr } from "@/lib/format/date";
import { parseMoney } from "@/lib/format/parse";
import { usePrefs } from "@/lib/prefs/store";
import { useOverview } from "@/lib/vault/useOverview";
import { LAB_BACK, Pct } from "./shared";

const SPEC = { target: "money", reserved: "money", monthly: "money", months: "int" } as const;
const LABELS = {
  target: "المبلغ الذي أريده",
  reserved: "ما جمعته له",
  monthly: "ما أستطيع ادخاره شهرياً",
  months: "خلال كم شهر؟",
};

export function AcceleratorLab() {
  const v = useOverview();
  const { numerals } = usePrefs();
  const [extra, setExtra] = useState("500");
  const [rev, setRev] = useState({ target: "", reserved: "", monthly: "", months: "24" });
  // Static header renders on the server, so it paints before the vault opens (LCP).
  const header = (
    <PageHeader
      title="كيف أنمّي فلوسي؟"
      term="Wealth Accelerator"
      back={LAB_BACK}
      glossary="فجوة التمويل"
      intro="أقوى رافعة بيدكِ هي الادخار الإضافي، لا العائد المتوقع. شاهدي كم شهراً يختصر كل ريال إضافي."
    />
  );
  if (v.status !== "ready")
    return (
      <div className="flex flex-col gap-6">
        {header}
        <VaultGate loading={v.status === "loading"}>{null}</VaultGate>
      </div>
    );
  const ex = parseMoney(extra);
  const m = (n: number | null) => (n === null ? "لا يكتمل بلا ادخار شهري" : monthsAr(n, numerals));
  const r = parseAll(SPEC, rev);
  const d = r.data;
  const monthsOk = d.months === null || (d.months >= 1 && d.months <= 600);
  const errors = { ...r.errors, ...(monthsOk ? {} : { months: "بين ١ و٦٠٠ شهر" }) };
  const plan =
    r.valid && monthsOk && d.target !== null && d.target > 0n && d.months !== null
      ? planGoal({
          target: d.target,
          reserved: d.reserved ?? ZERO,
          plannedMonthly: d.monthly ?? ZERO,
          months: d.months,
        })
      : null;

  return (
    <div className="flex flex-col gap-6">
      {header}
      <Section title="ريالات إضافية لكل حلم">
        <Field
          className="mb-4 max-w-xs"
          label="إضافة شهرية لكل حلم"
          value={extra}
          onChange={setExtra}
          error={ex.ok ? undefined : ex.error}
        />
        {v.overview.dreams.length === 0 ? (
          <p className="text-taupe">لا توجد أحلام بعد — أضيفي حلماً من «معرض أحلامي».</p>
        ) : (
          <div
            className="relative overflow-x-auto"
            tabIndex={0}
            role="region"
            aria-label="جدول قابل للتمرير أفقيًا"
          >
            <table className="w-full min-w-[34rem] text-sm">
              <caption className="sr-only">أثر الإضافة الشهرية على كل حلم</caption>
              <thead>
                <tr className="border-b border-hairline text-taupe">
                  <th className="py-2 text-start font-semibold">الحلم</th>
                  <th className="py-2 text-end font-semibold">المتبقي</th>
                  <th className="py-2 text-end font-semibold">الآن</th>
                  <th className="py-2 text-end font-semibold">مع الإضافة</th>
                  <th className="py-2 text-end font-semibold">أختصر</th>
                </tr>
              </thead>
              <tbody>
                {v.overview.dreams.map((dv) => {
                  const a = accelerate(
                    dv.dream.target,
                    dv.reservedActual,
                    dv.dream.plannedMonthly,
                    ex.ok ? (ex.value ?? ZERO) : ZERO,
                  );
                  return (
                    <tr key={dv.dream.id} className="border-b border-hairline/60">
                      <th scope="row" className="py-2 pe-3 text-start font-semibold">
                        {dv.dream.name}
                      </th>
                      <td className="py-2 pe-3 text-end whitespace-nowrap">
                        <Money value={a.gap} size="sm" />
                      </td>
                      <td className="py-2 pe-3 text-end whitespace-nowrap">{m(a.before)}</td>
                      <td className="py-2 pe-3 text-end whitespace-nowrap">{m(a.after)}</td>
                      <td className="py-2 text-end whitespace-nowrap font-semibold text-emerald">
                        {a.saved === null || a.saved === 0 ? "—" : monthsAr(a.saved, numerals)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>
      <Section title="الحاسبة العكسية">
        <p className="mb-3 text-sm text-taupe">
          اكتبي هدفاً ومدة: نحسب الادخار الشهري اللازم دون افتراض أي نمو، والعائد الذي ستحتاجينه لو
          ادخرتِ أقل.
        </p>
        <ErrorSummary errors={errors} labels={LABELS} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(Object.keys(SPEC) as (keyof typeof SPEC)[]).map((k) => (
            <Field
              key={k}
              kind={SPEC[k]}
              label={LABELS[k]}
              value={rev[k]}
              required={k === "target" || k === "months"}
              suffix={k === "months" ? "شهر" : undefined}
              onChange={(x) => setRev((s) => ({ ...s, [k]: x }))}
              error={errors[k]}
            />
          ))}
        </div>
        {plan && (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Stat label="المطلوب شهرياً بلا نمو">
              {plan.requiredMonthly === null ? (
                "—"
              ) : (
                <Money value={plan.requiredMonthly} size="md" />
              )}
            </Stat>
            <Stat label="الفجوة بادخاري الحالي">
              <Money value={plan.gap} size="md" />
            </Stat>
            <Stat
              label="العائد السنوي الذي يسدّ الفجوة"
              tone={plan.unrealisticReturn ? "risk" : undefined}
            >
              {plan.requiredAnnualReturn === null ? (
                "لا يوجد عائد معقول يسدّها"
              ) : (
                <Pct value={plan.requiredAnnualReturn} />
              )}
            </Stat>
          </div>
        )}
        {plan?.unrealisticReturn && (
          <Notice tone="risk" title="العائد المطلوب غير واقعي">
            أكثر من ١٢٪ سنوياً. الحلول الواقعية: مدة أطول، ادخار أكبر، أو هدف أصغر — لا مخاطرة أكبر.
          </Notice>
        )}
      </Section>
    </div>
  );
}
