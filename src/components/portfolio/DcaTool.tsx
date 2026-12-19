"use client";

import { useState } from "react";
import { ErrorSummary, Field, parseAll, SelectField } from "@/components/ui/form";
import { Notice, PageHeader, Section, Stat, VaultGate } from "@/components/ui/kit";
import { Money } from "@/components/ui/Money";
import type { Halalas } from "@/lib/finance-engine/money";
import { dcaSchedule } from "@/lib/finance-engine/portfolio";
import { sizeOrder, type SizingResult } from "@/lib/finance-engine/quotes";
import { formatDateAr, todayRiyadh } from "@/lib/format/date";
import { localizeDigits } from "@/lib/format/numbers";
import { ledgerSymbol, PRODUCTS } from "@/lib/market/products";
import { usePrefs } from "@/lib/prefs/store";
import { STALE_HOURS, usePortfolio } from "@/lib/vault/usePortfolio";

const BLOCKED_AR: Record<Extract<SizingResult, { status: "blocked" }>["reason"], string> = {
  stale_quote: "السعر المحفوظ أقدم من ٢٤ ساعة — حدّثيه أولاً، فلا نحسب عدد وحدات دقيقاً بسعر قديم.",
  missing_price: "لا يوجد سعر محفوظ لهذا المنتج — أدخليه في «محفظتي والأداء».",
  invalid_price: "السعر المحفوظ غير صالح.",
  below_minimum: "المبلغ أقل من سعر وحدة واحدة مع الرسوم.",
  fx_required: "السعر بالدولار ويحتاج تحويلاً بسعر صرف موثّق — لا نحسب الوحدات هنا.",
};

const SPEC = { total: "money", tranches: "int", start: "date", feeRate: "pct" } as const;
const LABELS = {
  total: "المبلغ الكلي",
  tranches: "عدد الدفعات",
  start: "تاريخ أول دفعة",
  feeRate: "عمولة الشراء",
};

function Sizing({ label, r }: { label: string; r: SizingResult }) {
  const { numerals } = usePrefs();
  return (
    <Stat label={label} tone={r.status === "blocked" ? "attention" : undefined}>
      {r.status === "ok" ? (
        <span className="text-sm">
          <span className="num text-lg font-bold">
            {localizeDigits(r.units.toString(), numerals)}
          </span>{" "}
          وحدة • الإجمالي <Money value={r.total} size="sm" /> • يتبقى{" "}
          <Money value={r.leftover} size="sm" />
        </span>
      ) : (
        <span className="text-sm">{BLOCKED_AR[r.reason]}</span>
      )}
    </Stat>
  );
}

export function DcaTool() {
  const p = usePortfolio();
  const { numerals } = usePrefs();
  const listed = PRODUCTS.filter((x) => x.liveQuoteSymbol);
  const [product, setProduct] = useState(ledgerSymbol(listed[0]!));
  const [every, setEvery] = useState<"1" | "2" | "3">("1");
  const [v, setV] = useState({ total: "", tranches: "6", start: todayRiyadh(), feeRate: "0.15" });
  // Static header renders on the server, so it paints before the vault opens (LCP).
  const header = (
    <PageHeader
      glossary="الشراء الدوري"
      title="متى وكم أشتري؟"
      term="DCA & Sizing"
      back={{ href: "/portfolio", label: "محفظتي وسجلّي" }}
      intro="دفعة واحدة أم شراء تدريجي؟ نوزّع المبلغ بدقة الهللة، ونحسب عدد الوحدات فقط عند وجود سعر حديث."
    />
  );
  if (p.status !== "ready")
    return (
      <div className="flex flex-col gap-6">
        {header}
        <VaultGate loading={p.status === "loading"}>{null}</VaultGate>
      </div>
    );

  const r = parseAll(SPEC, v);
  const d = r.data;
  const tranchesOk = d.tranches !== null && d.tranches >= 1 && d.tranches <= 120;
  const errors = {
    ...r.errors,
    ...(d.tranches !== null && !tranchesOk ? { tranches: "بين ١ و١٢٠" } : {}),
  };
  const ok = r.valid && tranchesOk && d.total !== null && d.total > 0n && d.start !== null;
  const plan = ok ? dcaSchedule(d.total!, d.tranches!, d.start!, Number(every)) : null;
  const quote = p.doc.quotes[product];
  const prod = PRODUCTS.find((x) => ledgerSymbol(x) === product);
  const size = (budget: Halalas): SizingResult | null =>
    quote
      ? sizeOrder({
          budget,
          quote,
          now: new Date(),
          feeRate: d.feeRate ?? "0",
          maxAgeHours: STALE_HOURS,
          unitStep: 1,
        })
      : { status: "blocked", reason: "missing_price" };

  return (
    <div className="flex flex-col gap-6">
      {header}
      <Notice tone="whisper" title="لا أحد يعرف اتجاه السوق">
        الدفعة الواحدة تعرّض المبلغ كله للسوق مبكراً، والشراء التدريجي يوزّع سعر الدخول ويخفف الندم. لا
        نتنبأ أيهما سيكون أفضل — اختاري ما يريحكِ وتلتزمين به.
      </Notice>
      <Section title="المدخلات">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <SelectField
            label="المنتج المدرج"
            value={product}
            onChange={setProduct}
            options={listed.map((x) => ({ value: ledgerSymbol(x), label: x.nameAr }))}
          />
          {(Object.keys(SPEC) as (keyof typeof SPEC)[]).map((k) => (
            <Field
              key={k}
              kind={SPEC[k]}
              label={LABELS[k]}
              value={v[k]}
              required={k !== "feeRate"}
              onChange={(x) => setV((s) => ({ ...s, [k]: x }))}
              error={errors[k]}
            />
          ))}
          <SelectField
            label="كل"
            value={every}
            onChange={setEvery}
            options={[
              { value: "1", label: "شهر" },
              { value: "2", label: "شهرين" },
              { value: "3", label: "٣ أشهر" },
            ]}
          />
        </div>
        <p className="mt-3 text-xs text-taupe">
          العمولة افتراض قابل للتعديل — راجعي جدول رسوم وسيطكِ.{" "}
          {prod && `التسوية: ${prod.mechanicsAr}`}
        </p>
      </Section>
      <ErrorSummary errors={errors} labels={LABELS} />
      {plan && (
        <>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <Sizing label="لو اشتريتِ دفعة واحدة اليوم" r={size(d.total!)!} />
            <Sizing label="الدفعة الأولى من الخطة" r={size(plan[0]!.amount)!} />
          </div>
          {quote && (
            <p className="text-xs text-taupe">
              السعر المستخدم: {localizeDigits(String(quote.price), numerals)}{" "}
              {quote.currency === "SAR" ? "ر.س" : "$"} بتاريخ{" "}
              {formatDateAr(quote.observedAt.slice(0, 10), numerals)} ({quote.source}).
            </p>
          )}
          <Section title="جدول الدفعات">
            <ol
              className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4"
              data-testid="dca-schedule"
            >
              {plan.map((t) => (
                <li key={t.n} className="rounded-xl bg-calc p-3 text-sm">
                  <p className="font-bold">الدفعة {localizeDigits(String(t.n), numerals)}</p>
                  <p className="text-taupe">{formatDateAr(t.date, numerals)}</p>
                  <Money value={t.amount} size="sm" />
                </li>
              ))}
            </ol>
            <p className="mt-3 text-xs text-taupe">
              عدد وحدات الدفعات اللاحقة يُحسب يومها بسعرها — لا نفترض أسعاراً مستقبلية.
            </p>
          </Section>
        </>
      )}
    </div>
  );
}
