"use client";

import { useState } from "react";
import Link from "next/link";
import { SelectField } from "@/components/ui/form";
import { Badge, Notice, Section } from "@/components/ui/kit";
import { Money } from "@/components/ui/Money";
import {
  allocationDrift,
  ASSET_CLASSES,
  CATEGORY_CLASS,
  type AssetClass,
  type RiskBand,
  type Weights,
} from "@/lib/finance-engine/lab";
import { add, type Halalas, ZERO } from "@/lib/finance-engine/money";
import { formatPercent } from "@/lib/format/numbers";
import { CLASS_AR } from "@/lib/lab/assumptions";
import { productBySymbol, symbolLabel } from "@/lib/market/products";
import { usePrefs } from "@/lib/prefs/store";
import { usePortfolio } from "@/lib/vault/usePortfolio";
import { Pct } from "./shared";

export interface DriftStrategy {
  id: string;
  name: string;
  w: Weights | null;
}

const STATUS = {
  within: { tone: "verified", label: "ضمن الهامش" },
  over: { tone: "attention", label: "أعلى من الهدف" },
  under: { tone: "whisper", label: "أقل من الهدف" },
} as const;

/** Ledger holdings by asset class vs. a chosen strategy. Education only: gaps, never trades. */
export function AllocationDrift({
  strategies,
  band,
}: {
  strategies: DriftStrategy[];
  band: RiskBand;
}) {
  const p = usePortfolio();
  const { numerals } = usePrefs();
  const [pick, setPick] = useState<string>(band);
  if (p.status !== "ready") return null;

  const chosen = strategies.find((s) => s.id === pick) ?? strategies[0]!;
  const picker = (
    <SelectField
      label="أقارن محفظتي بـ"
      value={chosen.id}
      onChange={setPick}
      options={strategies.map((s) => ({
        value: s.id,
        label: s.id === band ? `${s.name} (نمطي المعتمد)` : s.name,
      }))}
    />
  );

  let body;
  if (!p.state || !p.marked) {
    body = (
      <Notice tone="attention" title="السجل يحتاج مراجعة">
        لا يمكن قراءة الحيازات من سجل الاستثمار حالياً. راجعي{" "}
        <Link className="underline" href="/portfolio/ledger">
          السجل
        </Link>
        .
      </Notice>
    );
  } else if (p.marked.unvalued.length > 0) {
    body = (
      <Notice tone="attention" title="أسعار ناقصة">
        لا نقارن قبل تسعير كل الحيازات — ينقص سعر: {p.marked.unvalued.map(symbolLabel).join("، ")}.
        أضيفي سعراً مؤرخاً من{" "}
        <Link className="underline" href="/portfolio/holdings">
          الحيازات
        </Link>
        .
      </Notice>
    );
  } else {
    const values = Object.fromEntries(ASSET_CLASSES.map((c) => [c, ZERO])) as Record<
      AssetClass,
      Halalas
    >;
    values.cash = p.state.cash > 0n ? p.state.cash : ZERO;
    const outside: { symbol: string; value: Halalas }[] = [];
    for (const h of p.marked.holdings) {
      if (h.value === null || h.value <= 0n) continue;
      const cat = productBySymbol(h.symbol)?.category;
      const cls = cat ? CATEGORY_CLASS[cat] : null;
      if (cls) values[cls] = add(values[cls], h.value);
      else outside.push({ symbol: h.symbol, value: h.value });
    }
    const d = chosen.w ? allocationDrift(values, chosen.w) : null;
    body = !chosen.w ? (
      <p className="text-sm text-taupe">أكملي «توزيعي الخاص» بنسب مجموعها ١٠٠٪ لتقارني به.</p>
    ) : !d ? (
      <p className="text-taupe">
        لا توجد حيازات أو نقد في{" "}
        <Link className="underline" href="/portfolio/ledger">
          سجل الاستثمار
        </Link>{" "}
        بعد.
      </p>
    ) : (
      <>
        <div
          className="relative overflow-x-auto"
          tabIndex={0}
          role="region"
          aria-label="جدول انحراف المحفظة عن الاستراتيجية"
        >
          <table className="w-full min-w-[30rem] text-sm">
            <caption className="sr-only">مزيج المحفظة الحالي مقابل {chosen.name}</caption>
            <thead>
              <tr className="border-b border-hairline text-taupe">
                <th className="py-2 text-start font-semibold">الفئة</th>
                <th className="py-2 text-end font-semibold">القيمة</th>
                <th className="py-2 text-end font-semibold">الآن</th>
                <th className="py-2 text-end font-semibold">الهدف</th>
                <th className="py-2 text-end font-semibold">الفرق</th>
                <th className="py-2 text-end font-semibold">الحالة</th>
              </tr>
            </thead>
            <tbody>
              {d.rows.map((r) => (
                <tr key={r.cls} className="border-b border-hairline/60">
                  <th scope="row" className="py-2 pe-3 text-start font-normal">
                    {CLASS_AR[r.cls]}
                  </th>
                  <td className="py-2 pe-3 text-end whitespace-nowrap">
                    <Money value={r.value} size="sm" />
                  </td>
                  <td className="py-2 pe-3 text-end">
                    <Pct value={r.actual} digits={0} />
                  </td>
                  <td className="py-2 pe-3 text-end">
                    <Pct value={r.target} digits={0} />
                  </td>
                  <td className="num py-2 pe-3 text-end" dir="ltr">
                    {r.diff.gt(0) ? "+" : ""}
                    {formatPercent(r.diff, numerals, 0)}
                  </td>
                  <td className="py-2 text-end">
                    <Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Notice tone={d.within ? "verified" : "whisper"} role="status">
          {d.within
            ? "مزيجكِ ضمن هامش ±٥ نقاط من الاستراتيجية في كل فئة."
            : `أكبر انحراف ${formatPercent(d.maxGap, numerals, 0)}. من طرق إعادة التوازن المعروفة توجيه الإضافات الشهرية الجديدة نحو الفئة الأقل من هدفها بدل البيع — قرار يعود لكِ.`}
        </Notice>
        {outside.length > 0 && (
          <p className="text-xs text-taupe">
            خارج المقارنة لأن مكوّناتها مختلطة ولا نخمّنها:{" "}
            {outside.map((o) => symbolLabel(o.symbol)).join("، ")}.
          </p>
        )}
        {p.marked.anyStale && (
          <p className="text-xs text-terracotta">بعض الأسعار أقدم من ٢٤ ساعة؛ النسب تقريبية.</p>
        )}
      </>
    );
  }

  return (
    <Section title="هل ابتعدت محفظتي عن استراتيجيتي؟">
      <p className="mb-3 text-sm text-taupe">
        نقرأ حيازات سجل الاستثمار ونقده فقط، ونضعها بجانب الاستراتيجية التي تختارينها. مقارنة
        تعليمية — لا توصية ولا تنفيذ.
      </p>
      <div className="mb-4 max-w-xs">{picker}</div>
      <div className="flex flex-col gap-3">{body}</div>
    </Section>
  );
}
