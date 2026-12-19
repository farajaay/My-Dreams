"use client";

import { useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ErrorSummary, Field, parseAll, SelectField } from "@/components/ui/form";
import { Badge, btn, Notice, PageHeader, Section, Stat, VaultGate } from "@/components/ui/kit";
import { Money } from "@/components/ui/Money";
import { D } from "@/lib/finance-engine/decimal";
import { applyShock, type SourceKey } from "@/lib/finance-engine/lab";
import { sar } from "@/lib/finance-engine/money";
import type { SimResult } from "@/lib/finance-engine/simulation";
import { monthsAr } from "@/lib/format/date";
import { formatInteger, formatPercent, localizeDigits } from "@/lib/format/numbers";
import { moneyToInput } from "@/lib/format/parse";
import { KIT_SHOCKS } from "@/lib/lab/assumptions";
import { runSimulation } from "@/lib/lab/runSimulation";
import { usePrefs } from "@/lib/prefs/store";
import { useOverview } from "@/lib/vault/useOverview";
import { AssumptionTag, LAB_BACK, MaybeMoney, Pct } from "./shared";

const SOURCE_AR: Record<SourceKey, string> = {
  free: "النقد الحر",
  wallet: "صندوق دلعي",
  dreams: "مال الأحلام",
  emergency: "احتياطي الأمان",
  invested: "بيع استثمارات",
};

const SIM = {
  start: "money",
  monthly: "money",
  ret: "pct",
  vol: "pct",
  years: "int",
  target: "money",
} as const;
const SIM_L = {
  start: "المبلغ المستثمر اليوم",
  monthly: "الإضافة الشهرية",
  ret: "العائد السنوي المفترض",
  vol: "التقلب السنوي المفترض",
  years: "عدد السنوات",
  target: "هدف أريد بلوغه (اختياري)",
};

export function StressLab() {
  const v = useOverview();
  const { numerals } = usePrefs();
  const [sel, setSel] = useState(KIT_SHOCKS[0]!.id);
  const [simEdit, setSimEdit] = useState<Partial<Record<keyof typeof SIM, string>>>({});
  const [seed, setSeed] = useState(20261218);
  const [sim, setSim] = useState<
    { status: "idle" | "running" | "error" } | { status: "done"; r: SimResult }
  >({
    status: "idle",
  });
  // Static header renders on the server, so it paints before the vault opens (LCP).
  const header = (
    <PageHeader
      title="مختبر «ماذا لو؟»"
      term="15-Shock Stress Lab"
      back={LAB_BACK}
      glossary="التقلب"
      intro="خمس عشرة صدمة افتراضية، ومن أين ستُغطّى كل حاجة بالترتيب: النقد الحر، ثم الدلع، ثم الأحلام، ثم الاحتياطي، ثم البيع."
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
  const ctx = {
    gold: doc.profile.gold,
    monthlyIncome: doc.profile.monthlyIncome,
    monthlySavings: doc.profile.monthlySavings,
  };
  const results = KIT_SHOCKS.map((s) => applyShock(o, ctx, s));
  const cur = results.find((r) => r.shock.id === sel)!;
  const pct = (x: string) => formatPercent(new D(x), numerals, 0);

  const vals: Record<keyof typeof SIM, string> = {
    start: moneyToInput(o.invested),
    monthly: moneyToInput(doc.profile.monthlySavings),
    ret: "5",
    vol: "12",
    years: "10",
    target: "",
    ...simEdit,
  };
  const pr = parseAll(SIM, vals);
  const yrsOk = pr.data.years === null || (pr.data.years >= 1 && pr.data.years <= 50);
  const simErrors = { ...pr.errors, ...(yrsOk ? {} : { years: "بين ١ و٥٠" }) };
  const simOk =
    pr.valid && yrsOk && pr.data.ret !== null && pr.data.vol !== null && pr.data.years !== null;
  const unrealistic = pr.data.ret !== null && new D(pr.data.ret).gt("0.12");
  const toNum = (h: bigint | null) => (h === null ? 0 : Number(h) / 100);
  const run = async () => {
    if (!simOk) return;
    setSim({ status: "running" });
    try {
      const r = await runSimulation({
        startSar: toNum(pr.data.start),
        monthlySar: toNum(pr.data.monthly),
        annualReturn: Number(pr.data.ret),
        annualVol: Number(pr.data.vol),
        years: pr.data.years!,
        runs: 5000,
        seed,
        targetSar: pr.data.target === null ? undefined : toNum(pr.data.target),
      });
      setSim({ status: "done", r });
    } catch {
      setSim({ status: "error" });
    }
  };
  const compact = (n: number) =>
    localizeDigits(n >= 1000 ? `${Math.round(n / 1000)}` : `${Math.round(n)}`, numerals) +
    (n >= 1000 ? " ألف" : "");
  const sarOf = (n: number) => sar(n.toFixed(2));

  return (
    <div className="flex flex-col gap-6">
      {header}

      <Section title="الصدمات الخمس عشرة">
        <p className="mb-3 flex flex-wrap items-center gap-2 text-sm text-taupe">
          <AssumptionTag /> سيناريوهات تعليمية من نظامكِ، وليست توقعات.
        </p>
        <div
          className="relative overflow-x-auto"
          tabIndex={0}
          role="region"
          aria-label="جدول قابل للتمرير أفقيًا"
        >
          <table className="w-full min-w-[40rem] text-sm">
            <caption className="sr-only">أثر كل صدمة</caption>
            <thead>
              <tr className="border-b border-hairline text-taupe">
                <th className="py-2 text-start font-semibold">الصدمة</th>
                <th className="py-2 text-end font-semibold">السوق</th>
                <th className="py-2 text-end font-semibold">حاجة فورية</th>
                <th className="py-2 text-end font-semibold">ثروتي بعدها</th>
                <th className="py-2 text-end font-semibold">الأثر</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr
                  key={r.shock.id}
                  className={`border-b border-hairline/60 ${r.shock.id === sel ? "bg-petal/60" : ""}`}
                >
                  <th scope="row" className="py-2 pe-3 text-start">
                    <button
                      type="button"
                      className="tap text-start font-semibold text-plum underline-offset-4 hover:underline"
                      onClick={() => setSel(r.shock.id)}
                      aria-pressed={r.shock.id === sel}
                    >
                      {r.shock.nameAr}
                    </button>
                  </th>
                  <td className="py-2 pe-3 text-end num">{pct(String(r.shock.market))}</td>
                  <td className="py-2 pe-3 text-end whitespace-nowrap">
                    <Money value={r.shock.immediateNeed} size="sm" />
                  </td>
                  <td className="py-2 pe-3 text-end whitespace-nowrap">
                    <MaybeMoney value={r.netWorthAfter} />
                  </td>
                  <td className="py-2 text-end">
                    {r.uncovered > 0n ? (
                      <Badge tone="risk">عجز</Badge>
                    ) : r.needsSale ? (
                      <Badge tone="risk">بيع</Badge>
                    ) : r.touchesEmergency ? (
                      <Badge tone="attention">يمس الاحتياطي</Badge>
                    ) : r.touchesDreams ? (
                      <Badge tone="attention">يمس الأحلام</Badge>
                    ) : (
                      <Badge tone="verified">مغطّى</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title={`تفاصيل: ${cur.shock.nameAr}`}>
        <SelectField
          label="اختاري صدمة"
          value={sel}
          onChange={setSel}
          options={KIT_SHOCKS.map((s) => ({ value: s.id, label: s.nameAr }))}
        />
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Stat label="ثروتي قبل">
            <MaybeMoney value={cur.netWorthBefore} />
          </Stat>
          <Stat label="ثروتي بعد">
            <MaybeMoney value={cur.netWorthAfter} />
          </Stat>
          <Stat label="استثماراتي بعد الصدمة">
            <Money value={cur.investedAfter} size="sm" />
          </Stat>
          <Stat label="ذهبي بعد الصدمة">
            <Money value={cur.goldAfter} size="sm" />
          </Stat>
          <Stat label="احتياطي الأمان المتبقي">
            <Money value={cur.emergencyLeft} size="sm" />
          </Stat>
          <Stat
            label="كم يصمد الاحتياطي؟"
            tone={cur.runwayMonths !== null && cur.runwayMonths < 6 ? "attention" : undefined}
          >
            {cur.runwayMonths === null ? "لا عجز شهري" : monthsAr(cur.runwayMonths, numerals)}
          </Stat>
          <Stat label="زيادة تكلفة أحلامي بالتضخم الإضافي">
            <Money value={cur.dreamCostIncrease} size="sm" />
          </Stat>
          {cur.uncovered > 0n && (
            <Stat label="غير مغطّى" tone="risk">
              <Money value={cur.uncovered} size="sm" />
            </Stat>
          )}
        </div>
        {cur.drawn.length > 0 && (
          <ol className="mt-4 flex flex-col gap-1 text-sm">
            {cur.drawn.map((d, i) => (
              <li key={d.key}>
                <span className="num">{localizeDigits(String(i + 1), numerals)}</span>. من{" "}
                {SOURCE_AR[d.key]}: <Money value={d.amount} size="sm" />
              </li>
            ))}
          </ol>
        )}
      </Section>

      <Section title="محاكاة مونت كارلو">
        <p className="mb-3 flex flex-wrap items-center gap-2 text-sm text-taupe">
          <AssumptionTag /> ٥٬٠٠٠ مسار عشوائي بالعائد والتقلب اللذين تفترضينهما. النتيجة نطاق، لا
          وعد.
        </p>
        <ErrorSummary errors={simErrors} labels={SIM_L} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(Object.keys(SIM) as (keyof typeof SIM)[]).map((k) => (
            <Field
              key={k}
              kind={SIM[k]}
              label={SIM_L[k]}
              value={vals[k]}
              suffix={k === "years" ? "سنة" : undefined}
              onChange={(x) => setSimEdit((s) => ({ ...s, [k]: x }))}
              error={simErrors[k]}
            />
          ))}
        </div>
        {unrealistic && (
          <Notice tone="risk" title="عائد غير واقعي">
            العائد المفترض أعلى من ١٢٪ — النتائج ستكون متفائلة بشكل مضلل.
          </Notice>
        )}
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            className={btn.primary}
            disabled={!simOk || sim.status === "running"}
            onClick={run}
          >
            {sim.status === "running" ? "نحسب…" : "شغّلي المحاكاة"}
          </button>
          <button
            type="button"
            className={btn.ghost}
            disabled={sim.status === "running"}
            onClick={() => {
              setSeed((s) => s + 1);
              setSim({ status: "idle" });
            }}
          >
            بذرة عشوائية جديدة
          </button>
          <span className="self-center text-xs text-taupe">
            البذرة: <span className="num">{formatInteger(seed, numerals)}</span>
          </span>
        </div>
        <div aria-live="polite">
          {sim.status === "error" && (
            <p className="mt-3 text-sm font-semibold text-crimson">
              تعذّرت المحاكاة — راجعي المدخلات.
            </p>
          )}
          {sim.status === "done" && (
            <div className="mt-5 flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Stat label="حالة سيئة (١٠٪)">
                  <Money value={sarOf(sim.r.finalP10)} size="sm" />
                </Stat>
                <Stat label="الوسيط (٥٠٪)">
                  <Money value={sarOf(sim.r.finalP50)} size="sm" />
                </Stat>
                <Stat label="حالة جيدة (٩٠٪)">
                  <Money value={sarOf(sim.r.finalP90)} size="sm" />
                </Stat>
                <Stat label="مجموع ما أضعه">
                  <Money value={sarOf(sim.r.contributed)} size="sm" />
                </Stat>
                <Stat label="احتمال أن أنتهي بأقل مما وضعت">
                  <Pct value={new D(sim.r.probLoss)} />
                </Stat>
                {sim.r.probTarget !== null && (
                  <Stat label="احتمال بلوغ هدفي">
                    <Pct value={new D(sim.r.probTarget)} />
                  </Stat>
                )}
              </div>
              <figure className="flex flex-col gap-2">
                <div className="money h-56 w-full sm:h-64" dir="ltr" aria-hidden>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      accessibilityLayer={false}
                      tabIndex={-1}
                      data={sim.r.years.map((y, i) => ({
                        y: localizeDigits(String(y), numerals),
                        p10: sim.r.p10[i],
                        p50: sim.r.p50[i],
                        p90: sim.r.p90[i],
                      }))}
                      margin={{ top: 10, right: 8, bottom: 0, left: 8 }}
                    >
                      <CartesianGrid vertical={false} stroke="#E6DAC8" />
                      <XAxis
                        dataKey="y"
                        reversed
                        tick={{ fill: "#6E6367", fontSize: 12 }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        orientation="right"
                        tickFormatter={compact}
                        width={58}
                        tick={{ fill: "#6E6367", fontSize: 12 }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip formatter={(x) => compact(Number(x))} />
                      <Line
                        type="monotone"
                        dataKey="p90"
                        name="جيدة"
                        stroke="#C9A66B"
                        strokeWidth={2}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="p50"
                        name="الوسيط"
                        stroke="#4A2036"
                        strokeWidth={3}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="p10"
                        name="سيئة"
                        stroke="#8C4A5E"
                        strokeWidth={2}
                        strokeDasharray="5 4"
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <figcaption className="text-xs text-taupe">
                  الخط الداكن: الوسيط • الذهبي: حالة جيدة (٩٠٪) • المتقطع: حالة سيئة (١٠٪). القيم
                  بالريال الاسمي دون خصم التضخم.
                </figcaption>
              </figure>
            </div>
          )}
        </div>
      </Section>
    </div>
  );
}
