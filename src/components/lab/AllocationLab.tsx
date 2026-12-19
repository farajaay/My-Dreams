"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { AllocationDonut } from "@/components/charts/AllocationDonut";
import { Field } from "@/components/ui/form";
import { Badge, Notice, PageHeader, Section, VaultGate } from "@/components/ui/kit";
import { Money } from "@/components/ui/Money";
import { D, type DecInput } from "@/lib/finance-engine/decimal";
import { KIT } from "@/lib/finance-engine/fixtures";
import {
  ASSET_CLASSES,
  blendedVol,
  compareStrategy,
  nineBuckets,
  PRESET_WEIGHTS,
  riskProfile,
  weightsValid,
  type AssetClass,
  type ClassAssumption,
  type Weights,
} from "@/lib/finance-engine/lab";
import { add, ZERO } from "@/lib/finance-engine/money";
import { formatPercent } from "@/lib/format/numbers";
import { moneyToInput, parseMoney, parsePercent } from "@/lib/format/parse";
import { BAND_AR, BUCKET_AR, CLASS_AR, DEFAULT_CLASS_ASSUMPTIONS } from "@/lib/lab/assumptions";
import { usePrefs } from "@/lib/prefs/store";
import { useOverview } from "@/lib/vault/useOverview";
import { AssumptionTag, LAB_BACK, Pct } from "./shared";

const COLORS = [
  "#4A2036",
  "#8C4A5E",
  "#C9A66B",
  "#6F8F7A",
  "#B98AA0",
  "#2F6B5A",
  "#E2C9A0",
  "#9B7B4F",
];
// Loads the product registry and ledger replay only on this page, after first paint.
const AllocationDrift = dynamic(() => import("./AllocationDrift").then((m) => m.AllocationDrift), {
  ssr: false,
});
const toPctInput = (x: DecInput) => String(new D(x).times(100).toNumber());
type Str<T> = { [K in keyof T]: string };

export function AllocationLab() {
  const v = useOverview();
  const { numerals } = usePrefs();
  const [custom, setCustom] = useState<Str<Record<AssetClass, string>>>({
    cash: "25",
    sukuk: "25",
    equity: "40",
    gold: "10",
  });
  const [assume, setAssume] = useState<Record<AssetClass, Str<ClassAssumption>>>(
    () =>
      Object.fromEntries(
        ASSET_CLASSES.map((c) => [
          c,
          {
            annualReturn: toPctInput(DEFAULT_CLASS_ASSUMPTIONS[c].annualReturn),
            shock: toPctInput(DEFAULT_CLASS_ASSUMPTIONS[c].shock),
            vol: toPctInput(DEFAULT_CLASS_ASSUMPTIONS[c].vol),
          },
        ]),
      ) as Record<AssetClass, Str<ClassAssumption>>,
  );
  const [monthlyIn, setMonthlyIn] = useState<string | null>(null);
  // Static header renders on the server, so it paints before the vault opens (LCP).
  const header = (
    <PageHeader
      title="كيف أوزع فلوسي؟"
      term="Allocation Engine"
      back={LAB_BACK}
      glossary="توزيع الأصول"
      intro="أين يجلس كل ريال اليوم، وكيف تبدو أربع طرق لتوزيع المال القابل للنمو — مقارنة تعليمية، لا توصية ولا تنفيذ."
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
  const buckets = nineBuckets(o, doc.profile.gold, doc.profile.debt);
  const positive = buckets.rows.filter((r) => r.value > 0n && r.key !== "debt");
  const nearest = o.dreams
    .filter((d) => !d.dream.postponable && d.reservedActual < d.dream.target)
    .map((d) => d.monthsLeft)
    .sort((a, b) => a - b)[0];
  const rp = riskProfile(
    doc.personality,
    KIT.behavioralRiskQuestions.map((q) => q.id),
    {
      emergencyFull: o.emergencyFull,
      nearestFixedDreamMonths: nearest ?? null,
    },
  );

  // Parse assumptions (percent inputs) → decimals; any bad cell blocks the comparison.
  const errors: string[] = [];
  const parsed = {} as Record<AssetClass, ClassAssumption>;
  for (const c of ASSET_CLASSES) {
    const a = assume[c];
    const r = parsePercent(a.annualReturn),
      s = parsePercent(a.shock),
      vo = parsePercent(a.vol);
    if (!r.ok || !s.ok || !vo.ok || r.value === null || s.value === null || vo.value === null)
      errors.push(CLASS_AR[c]);
    else parsed[c] = { annualReturn: r.value, shock: s.value, vol: vo.value };
  }
  const customW = {} as Weights;
  let customOk = true;
  for (const c of ASSET_CLASSES) {
    const r = parsePercent(custom[c]);
    if (!r.ok || r.value === null) customOk = false;
    else customW[c] = r.value;
  }
  customOk = customOk && weightsValid(customW);

  const monthlyRaw = monthlyIn ?? moneyToInput(doc.profile.monthlySavings);
  const monthly = parseMoney(monthlyRaw);
  const growthMoney = add(o.invested ?? ZERO, o.freeCash);
  const strategies: { id: string; name: string; w: Weights | null }[] = [
    { id: "conservative", name: BAND_AR.conservative, w: PRESET_WEIGHTS.conservative },
    { id: "balanced", name: BAND_AR.balanced, w: PRESET_WEIGHTS.balanced },
    { id: "growth", name: BAND_AR.growth, w: PRESET_WEIGHTS.growth },
    { id: "custom", name: "توزيعي الخاص", w: customOk ? customW : null },
  ];
  const ready = errors.length === 0 && monthly.ok;
  const fmt = (x: DecInput) => formatPercent(new D(x), numerals, 0);

  return (
    <div className="flex flex-col gap-6">
      {header}

      <Section title="السلال التسع اليوم">
        {positive.length > 0 ? (
          <AllocationDonut
            centerLabel="صافي الثروة"
            slices={positive.map((r, i) => ({
              key: r.key,
              label: BUCKET_AR[r.key],
              value: r.value,
              color: COLORS[i % COLORS.length]!,
            }))}
          />
        ) : (
          <p className="text-taupe">لا توجد مبالغ مؤكدة بعد — أكملي «خطوات البداية».</p>
        )}
        <div
          className="relative mt-5 overflow-x-auto"
          tabIndex={0}
          role="region"
          aria-label="جدول توزيع الاستراتيجيات"
        >
          <table className="w-full min-w-[22rem] text-sm">
            <caption className="sr-only">السلال التسع</caption>
            <thead>
              <tr className="border-b border-hairline text-taupe">
                <th className="py-2 text-start font-semibold">السلة</th>
                <th className="py-2 text-end font-semibold">المبلغ</th>
              </tr>
            </thead>
            <tbody>
              {buckets.rows.map((r) => (
                <tr key={r.key} className="border-b border-hairline/60">
                  <th scope="row" className="py-2 pe-4 text-start font-normal">
                    {BUCKET_AR[r.key]}
                  </th>
                  <td className="py-2 text-end">
                    <Money value={r.value} size="sm" />
                  </td>
                </tr>
              ))}
              <tr>
                <th scope="row" className="py-2 text-start font-bold">
                  المجموع = صافي الثروة
                </th>
                <td className="py-2 text-end font-bold">
                  <Money value={buckets.total} size="sm" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="افتراضاتي لكل فئة">
        <p className="mb-3 flex flex-wrap items-center gap-2 text-sm text-taupe">
          <AssumptionTag /> أرقام تضعينها أنتِ للمقارنة، وليست توقعات ولا أسعار سوق. عدّليها كما
          تشائين.
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {ASSET_CLASSES.map((c) => (
            <fieldset key={c} className="rounded-xl border border-hairline p-3">
              <legend className="px-1 text-sm font-bold">{CLASS_AR[c]}</legend>
              <div className="grid grid-cols-3 gap-2">
                {(["annualReturn", "shock", "vol"] as const).map((k) => (
                  <Field
                    key={k}
                    kind="pct"
                    label={k === "annualReturn" ? "عائد سنوي" : k === "shock" ? "سنة سيئة" : "تقلب"}
                    value={assume[c][k]}
                    onChange={(x) => setAssume((s) => ({ ...s, [c]: { ...s[c], [k]: x } }))}
                    error={parsePercent(assume[c][k]).ok ? undefined : "نسبة غير صالحة"}
                  />
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      </Section>

      <Section title="توزيعي الخاص">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {ASSET_CLASSES.map((c) => (
            <Field
              key={c}
              kind="pct"
              label={CLASS_AR[c]}
              value={custom[c]}
              onChange={(x) => setCustom((s) => ({ ...s, [c]: x }))}
            />
          ))}
        </div>
        {!customOk && (
          <p role="alert" className="mt-2 text-sm font-semibold text-crimson">
            النسب يجب أن تكون بين ٠ و١٠٠ ومجموعها ١٠٠٪ بالضبط.
          </p>
        )}
        <Field
          className="mt-4 max-w-xs"
          label="الإضافة الشهرية للمقارنة"
          value={monthlyRaw}
          onChange={setMonthlyIn}
          error={monthly.ok ? undefined : monthly.error}
        />
      </Section>

      <Section title="المقارنة على ١٠ سنوات">
        <p className="mb-3 text-sm text-taupe">
          المال القابل للنمو اليوم: <Money value={growthMoney} size="sm" /> (استثماراتكِ + النقد الحر
          فقط؛ الاحتياطي والأحلام والدلع لا تدخل المخاطرة). نمطكِ المعتمد:{" "}
          <strong>{BAND_AR[rp.effective]}</strong>.
        </p>
        {!ready ? (
          <Notice tone="attention" title="صحّحي المدخلات أولاً">
            {errors.length
              ? `افتراضات غير مكتملة: ${errors.join("، ")}`
              : "الإضافة الشهرية غير صالحة."}
          </Notice>
        ) : (
          <div
            className="relative overflow-x-auto"
            tabIndex={0}
            role="region"
            aria-label="جدول المقارنة على ١٠ سنوات"
          >
            <table className="w-full min-w-[40rem] text-sm">
              <caption className="sr-only">مقارنة الاستراتيجيات الأربع</caption>
              <thead>
                <tr className="border-b border-hairline text-taupe">
                  <th className="py-2 text-start font-semibold">الاستراتيجية</th>
                  <th className="py-2 text-start font-semibold">التوزيع</th>
                  <th className="py-2 text-end font-semibold">العائد المفترض</th>
                  <th className="py-2 text-end font-semibold">بعد التضخم</th>
                  <th className="py-2 text-end font-semibold">تقلب تقريبي</th>
                  <th className="py-2 text-end font-semibold">خسارة سنة سيئة</th>
                  <th className="py-2 text-end font-semibold">بعد ١٠ سنوات</th>
                  <th className="py-2 text-end font-semibold">يناسبني؟</th>
                </tr>
              </thead>
              <tbody>
                {strategies.map((s) => {
                  if (!s.w)
                    return (
                      <tr key={s.id} className="border-b border-hairline/60">
                        <th scope="row" className="py-2 text-start">
                          {s.name}
                        </th>
                        <td colSpan={7} className="py-2 text-taupe">
                          أكملي نسباً مجموعها ١٠٠٪
                        </td>
                      </tr>
                    );
                  const r = compareStrategy(
                    s.w,
                    parsed,
                    growthMoney,
                    monthly.value ?? ZERO,
                    doc.profile.annualInflation,
                    rp.effective,
                  );
                  return (
                    <tr key={s.id} className="border-b border-hairline/60 align-top">
                      <th scope="row" className="py-2 pe-3 text-start whitespace-nowrap">
                        {s.name}
                      </th>
                      <td className="py-2 pe-3 text-xs text-taupe">
                        {ASSET_CLASSES.map((c) => `${CLASS_AR[c]} ${fmt(s.w![c])}`).join(" • ")}
                      </td>
                      <td className="py-2 pe-3 text-end">
                        <Pct value={r.blendedReturn} />
                      </td>
                      <td className="py-2 pe-3 text-end">
                        <Pct value={r.realReturn} />
                      </td>
                      <td className="py-2 pe-3 text-end">
                        <Pct value={blendedVol(s.w, parsed)} />
                      </td>
                      <td className="py-2 pe-3 text-end whitespace-nowrap">
                        <Money value={r.badYearLoss} size="sm" />
                      </td>
                      <td className="py-2 pe-3 text-end whitespace-nowrap">
                        <Money value={r.value10y} size="sm" />
                      </td>
                      <td className="py-2 text-end">
                        <Badge tone={r.fits ? "verified" : "attention"}>
                          {r.fits ? "ضمن نمطي" : "أجرأ من نمطي"}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-taupe">
          التقلب التقريبي يفترض عدم الارتباط بين الفئات (تبسيط معلن). لا ننفّذ أي صفقة ولا نربط أي
          حساب — هذه أداة تفكير فقط.
        </p>
      </Section>

      <AllocationDrift strategies={strategies} band={rp.effective} />
    </div>
  );
}
