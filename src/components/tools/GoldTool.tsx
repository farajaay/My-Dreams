"use client";

import { useState } from "react";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { ErrorSummary, Field, parseAll, SelectField } from "@/components/ui/form";
import { Notice, PageHeader, Section, Stat } from "@/components/ui/kit";
import { Money } from "@/components/ui/Money";
import products from "@/data/kit/saudi-products.json";
import { goldPurchase } from "@/lib/finance-engine/gold";
import { ZERO } from "@/lib/finance-engine/money";
import { formatPercent, localizeDigits } from "@/lib/format/numbers";
import { usePrefs } from "@/lib/prefs/store";

const SPEC = {
  grams: "decimal",
  price: "decimal",
  making: "money",
  discount: "pct",
  storage: "money",
} as const;
const LABELS = {
  grams: "الوزن بالغرام",
  price: "سعر غرام الذهب الخالص (٢٤) بالريال",
  making: "المصنعية الإجمالية",
  discount: "خصم التاجر عند البيع",
  storage: "تخزين للفترة",
};
const goldProducts = products.products.filter((p) => p.category === "gold");

export function GoldTool() {
  const { numerals } = usePrefs();
  const [kind, setKind] = useState<"jewelry" | "bullion">("jewelry");
  const [karat, setKarat] = useState("21");
  const [v, setV] = useState({ grams: "", price: "", making: "", discount: "3", storage: "" });
  const r = parseAll(SPEC, v);
  const grams = r.data.grams;
  const price = r.data.price;
  const ok = r.valid && grams !== null && price !== null && Number(grams) > 0 && Number(price) > 0;
  const g = ok
    ? goldPurchase({
        kind,
        grams: grams!,
        karat,
        pricePerPureGram: price!,
        makingCharge: r.data.making ?? ZERO,
        dealerDiscount: r.data.discount ?? "0",
        storage: r.data.storage ?? ZERO,
      })
    : null;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        glossary="المصنعية"
        title="ذهبي ومجوهراتي"
        term="Gold & VAT Calculator"
        back={{ href: "/dreams", label: "أحلامي وقراراتي" }}
        intro="ذهب الزينة للاستمتاع، والسبائك أو صندوق الذهب للادخار — لكل منها تكلفة مختلفة عند الشراء والبيع."
      />
      <Section title="المدخلات">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <SelectField
            label="النوع"
            value={kind}
            onChange={setKind}
            options={[
              { value: "jewelry", label: "مجوهرات للزينة" },
              { value: "bullion", label: "سبائك استثمارية" },
            ]}
          />
          <SelectField
            label="العيار"
            value={karat}
            onChange={setKarat}
            options={["24", "22", "21", "18"].map((k) => ({ value: k, label: `عيار ${k}` }))}
          />
          <Field
            kind="decimal"
            suffix="غرام"
            label={LABELS.grams}
            value={v.grams}
            onChange={(x) => setV((s) => ({ ...s, grams: x }))}
            error={r.errors.grams}
          />
          <Field
            kind="decimal"
            suffix="ر.س"
            label={LABELS.price}
            value={v.price}
            onChange={(x) => setV((s) => ({ ...s, price: x }))}
            error={r.errors.price}
            hint="اكتبي سعراً موثّقاً بتاريخ اليوم. السعر المباشر يصل مع مرحلة الأسعار الحية."
          />
          <Field
            label={LABELS.making}
            value={v.making}
            onChange={(x) => setV((s) => ({ ...s, making: x }))}
            error={r.errors.making}
          />
          <Field
            kind="pct"
            label={LABELS.discount}
            value={v.discount}
            onChange={(x) => setV((s) => ({ ...s, discount: x }))}
            error={r.errors.discount}
          />
          <Field
            label={LABELS.storage}
            value={v.storage}
            onChange={(x) => setV((s) => ({ ...s, storage: x }))}
            error={r.errors.storage}
          />
        </div>
      </Section>
      <ErrorSummary errors={r.errors} labels={LABELS} />
      {g && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="وزن الذهب الخالص">
              {localizeDigits(g.pureGrams.toDecimalPlaces(3).toString(), numerals)} غرام
            </Stat>
            <Stat label="قيمة المعدن">
              <Money value={g.metalValue} size="md" />
            </Stat>
            <Stat label={`ضريبة القيمة المضافة (${formatPercent(g.vatRate, numerals, 0)})`}>
              <Money value={g.vat} size="md" />
            </Stat>
            <Stat label="التكلفة الكاملة">
              <Money value={g.totalCost} size="md" />
            </Stat>
            <Stat label="لو بعتِ فوراً">
              <Money value={g.instantBuyback} size="md" />
            </Stat>
            <Stat label="فرق التسييل" tone={g.liquidationGap < 0n ? "attention" : "verified"}>
              <Money value={g.liquidationGap} size="md" />
            </Stat>
            <Stat label="سعر الغرام الخالص للتعادل">
              {g.breakEvenPerPureGram ? (
                <>{localizeDigits(g.breakEvenPerPureGram.toFixed(2), numerals)} ر.س</>
              ) : (
                "—"
              )}
            </Stat>
          </div>
          {kind === "jewelry" ? (
            <Notice tone="whisper">
              المجوهرات متعة تستحقينها — لكن المصنعية والضريبة لا تعودان عند البيع، لذلك لا نحسبها
              ادخاراً.
            </Notice>
          ) : g.vatRate.isZero() ? (
            <Notice tone="verified">
              السبائك بنقاء ٩٩٪ فأكثر تُعامل كذهب استثماري بنسبة ٠٪ حسب إرشادات هيئة الزكاة والضريبة
              والجمارك — تأكدي أن الفاتورة تذكر ذلك صراحة.
            </Notice>
          ) : (
            <Notice tone="attention">النقاء أقل من ٩٩٪، فتُطبق ضريبة ١٥٪ حتى لو كانت سبيكة.</Notice>
          )}
        </>
      )}
      <Section title="بدائل للادخار في الذهب">
        <ul className="flex flex-col gap-3 text-sm">
          {goldProducts.map((p) => (
            <li key={p.id} className="rounded-xl bg-calc p-3">
              <p className="font-bold">
                {p.nameAr}
                {p.liveQuoteSymbol && p.liveQuoteSymbol.endsWith(".SR") && (
                  <bdi className="term">{p.liveQuoteSymbol}</bdi>
                )}
              </p>
              <p className="text-taupe">
                {p.mechanicsAr} • {p.risksAndFeesAr}
              </p>
              <ExternalLink href={p.officialUrl}>الصفحة الرسمية</ExternalLink>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-taupe">
          للزكاة أحكام تختلف بين ذهب الزينة المستعمل والذهب المدّخر — راجعي جهة شرعية موثوقة. هذه
          أداة تعليمية للمقارنة وليست توصية شراء.
        </p>
      </Section>
    </div>
  );
}
