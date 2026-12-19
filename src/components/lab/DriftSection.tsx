"use client";

import { useState } from "react";
import { Field, SelectField } from "@/components/ui/form";
import { Badge, Notice, Section } from "@/components/ui/kit";
import { Money } from "@/components/ui/Money";
import { D, type Dec } from "@/lib/finance-engine/decimal";
import {
  allocationDrift,
  ASSET_CLASSES,
  type DriftStatus,
  type Weights,
} from "@/lib/finance-engine/lab";
import { add, neg, sum, ZERO, type Halalas } from "@/lib/finance-engine/money";
import { formatPercent } from "@/lib/format/numbers";
import { parsePercent } from "@/lib/format/parse";
import { CLASS_AR } from "@/lib/lab/assumptions";
import { currentMix } from "@/lib/lab/drift";
import { symbolLabel } from "@/lib/market/products";
import { usePrefs } from "@/lib/prefs/store";
import { usePortfolio } from "@/lib/vault/usePortfolio";
import { AssumptionTag, Pct } from "./shared";

const STATUS: Record<DriftStatus, { tone: "verified" | "attention"; label: string }> = {
  within: { tone: "verified", label: "ضمن الخطة" },
  over: { tone: "attention", label: "أعلى من الخطة" },
  under: { tone: "attention", label: "أقل من الخطة" },
};

/** Today's holdings mix against a chosen strategy. Education only: no trades, no advice. */
export default function DriftSection({
  strategies,
  initial,
  freeCash,
}: {
  strategies: { id: string; name: string; w: Weights | null }[];
  initial: string;
  freeCash: Halalas;
}) {
  const p = usePortfolio();
  const { numerals } = usePrefs();
  const [pick, setPick] = useState(initial);
  const [tolIn, setTolIn] = useState("5");
  if (p.status !== "ready") return null;

  const options = strategies.filter((s) => s.w);
  const chosen = options.find((s) => s.id === pick) ?? options[0]!;
  const tol = parsePercent(tolIn);
  const tolOk = tol.ok && tol.value !== null && new D(tol.value).gte(0) && new D(tol.value).lte(1);
  const mix = currentMix(p.marked?.holdings ?? [], add(p.state?.cash ?? ZERO, freeCash));
  const drift = tolOk ? allocationDrift(mix.values, chosen.w!, tol.value!) : null;
  const unclassifiedTotal = sum(mix.unclassified.map((u) => u.value));
  const fmtPts = (x: Dec) =>
    `${x.gt(0) ? "+" : x.lt(0) ? "−" : ""}${formatPercent(x.abs(), numerals, 1)}`;

  return (
    <Section title="هل محفظتي على خطتي؟">
      <p className="mb-3 text-sm text-taupe">
        نقارن ما تملكينه اليوم (من سجل العمليات، مع النقد الحر) بالاستراتيجية التي تختارينها. أداة
        فهم فقط: لا نقترح بيعاً ولا شراءً.
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <SelectField
          label="أقارن بـ"
          value={chosen.id}
          onChange={setPick}
          options={options.map((s) => ({ value: s.id, label: s.name }))}
        />
        <Field
          kind="pct"
          label="هامش مقبول (نقاط)"
          value={tolIn}
          onChange={setTolIn}
          error={tolOk ? undefined : "نسبة بين ٠ و١٠٠"}
        />
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-taupe">
        <AssumptionTag /> الهامش رقمكِ أنتِ: انحراف أصغر منه لا يستحق القلق.
      </p>

      {p.error && (
        <Notice tone="risk" title="سجل العمليات غير متسق">
          صحّحي السجل أولاً من صفحة «سجل العمليات».
        </Notice>
      )}
      {mix.unvalued.length > 0 && (
        <div className="mt-4">
          <Notice tone="attention" title="النتيجة جزئية">
            بلا سعر بعد: {mix.unvalued.map(symbolLabel).join("، ")}. حدّثي الأسعار من «محفظتي».
          </Notice>
        </div>
      )}
      {mix.unclassified.length > 0 && (
        <div className="mt-4">
          <Notice title="خارج المقارنة">
            منتجات مختلطة لا نخمّن توزيعها (<Money value={unclassifiedTotal} size="sm" />
            ): {mix.unclassified.map((u) => symbolLabel(u.symbol)).join("، ")}.
          </Notice>
        </div>
      )}

      {!drift ? (
        <p className="mt-4 text-taupe">
          {tolOk
            ? "لا توجد استثمارات أو نقد حر مصنّف بعد — سجّلي عملياتكِ في «سجل العمليات»."
            : "صحّحي الهامش أولاً."}
        </p>
      ) : (
        <>
          <p className="mt-4 text-sm" role="status">
            {drift.onPlan ? (
              <Badge tone="verified">كل الفئات ضمن الهامش</Badge>
            ) : (
              <>
                أكبر انحراف:{" "}
                <strong className="num">{formatPercent(drift.maxGap, numerals, 1)}</strong> عن «
                {chosen.name}».
              </>
            )}
          </p>
          <div
            className="relative mt-3 overflow-x-auto"
            tabIndex={0}
            role="region"
            aria-label="جدول الانحراف عن الخطة"
          >
            <table className="w-full min-w-[34rem] text-sm">
              <caption className="sr-only">توزيعي اليوم مقابل «{chosen.name}»</caption>
              <thead>
                <tr className="border-b border-hairline text-taupe">
                  <th className="py-2 text-start font-semibold">الفئة</th>
                  <th className="py-2 text-end font-semibold">اليوم</th>
                  <th className="py-2 text-end font-semibold">نسبتها</th>
                  <th className="py-2 text-end font-semibold">الخطة</th>
                  <th className="py-2 text-end font-semibold">الفرق</th>
                  <th className="py-2 text-end font-semibold">بالريال</th>
                  <th className="py-2 text-end font-semibold">الحالة</th>
                </tr>
              </thead>
              <tbody>
                {drift.rows.map((r) => (
                  <tr key={r.cls} className="border-b border-hairline/60">
                    <th scope="row" className="py-2 pe-3 text-start font-normal whitespace-nowrap">
                      {CLASS_AR[r.cls]}
                    </th>
                    <td className="py-2 pe-3 text-end whitespace-nowrap">
                      <Money value={r.value} size="sm" />
                    </td>
                    <td className="py-2 pe-3 text-end">
                      <Pct value={r.current} />
                    </td>
                    <td className="py-2 pe-3 text-end">
                      <Pct value={r.target} digits={0} />
                    </td>
                    <td className="num py-2 pe-3 text-end" dir="ltr">
                      {fmtPts(r.gap)}
                    </td>
                    <td className="py-2 pe-3 text-end whitespace-nowrap">
                      <Money value={neg(r.toTarget)} size="sm" />
                    </td>
                    <td className="py-2 text-end">
                      <Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge>
                    </td>
                  </tr>
                ))}
                <tr>
                  <th scope="row" className="py-2 text-start font-bold">
                    المجموع المصنّف
                  </th>
                  <td className="py-2 text-end font-bold whitespace-nowrap">
                    <Money value={drift.total} size="sm" />
                  </td>
                  <td colSpan={5} />
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-taupe">
            «بالريال» = الفرق بين ما في الفئة اليوم وما كانت ستحمله لو طابقت الخطة تماماً؛ مجموعه
            صفر. كثيرون يعودون للخطة بتوجيه الإضافات الشهرية القادمة نحو الفئة الأقل، دون بيع — قرار
            لكِ وحدكِ. التصنيف بحسب فئة المنتج في السجل:{" "}
            {ASSET_CLASSES.map((c) => CLASS_AR[c]).join("، ")}.
          </p>
        </>
      )}
    </Section>
  );
}
