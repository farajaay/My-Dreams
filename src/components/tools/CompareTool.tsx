"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ErrorSummary, Field, parseAll } from "@/components/ui/form";
import { Badge, Notice, PageHeader, Section } from "@/components/ui/kit";
import { Money } from "@/components/ui/Money";
import { compareDecisions, HORIZONS, type DecisionScenario } from "@/lib/finance-engine/decisions";
import { KIT } from "@/lib/finance-engine/fixtures";
import { fromJsonHalalas, sar, ZERO, type Halalas } from "@/lib/finance-engine/money";
import { formatMoney, localizeDigits } from "@/lib/format/numbers";
import { moneyToInput } from "@/lib/format/parse";
import { usePrefs } from "@/lib/prefs/store";
import { useOverview } from "@/lib/vault/useOverview";

const preset = KIT.demoVault.decisionMatrixPreset;
const COLORS = ["#4A2036", "#8C4A64", "#C9A66B", "#1E5C47"];
const ROWS = [
  { key: "car", label: "مخصص السيارة" },
  { key: "photo", label: "مخصص مشروع التصوير" },
  { key: "invest", label: "مخصص الاستثمار" },
  { key: "liquidity", label: "مخصص السيولة والأمان" },
] as const;

export function CompareTool() {
  const { numerals } = usePrefs();
  const st = useOverview();
  const [a, setA] = useState({
    capital: moneyToInput(fromJsonHalalas(preset.capitalHalalas)),
    ret: String(preset.annualNetReturn * 100),
    yld: String(preset.annualCashYield * 100),
    shock: String(preset.stressShockPct * 100),
    dep: String(preset.car5YrDepreciation * 100),
    roi: String(preset.photoMonthlyRoiPct * 100),
  });
  const [sc, setSc] = useState(
    preset.scenarios.map((s) => ({
      id: s.id,
      name: s.nameAr,
      car: moneyToInput(fromJsonHalalas(s.carHalalas)),
      photo: moneyToInput(fromJsonHalalas(s.photoHalalas)),
      invest: moneyToInput(fromJsonHalalas(s.investHalalas)),
      liquidity: moneyToInput(fromJsonHalalas(s.liquidityHalalas)),
    })),
  );
  const pa = parseAll(
    { capital: "money", ret: "pct", yld: "pct", shock: "pct", dep: "pct", roi: "pct" } as const,
    a,
  );
  const ps = sc.map((s) =>
    parseAll({ car: "money", photo: "money", invest: "money", liquidity: "money" } as const, s),
  );
  const valid = pa.valid && ps.every((p) => p.valid) && pa.data.capital !== null;
  const essentials =
    st.status === "ready" && st.doc.profile.monthlyEssentials !== null
      ? ((st.doc.profile.monthlyEssentials +
          (st.doc.profile.monthlyCommitments ?? ZERO)) as Halalas)
      : sar(6000);

  const scenarios: DecisionScenario[] = sc.map((s, i) => ({
    id: s.id,
    name: s.name,
    car: ps[i]!.data.car ?? ZERO,
    photo: ps[i]!.data.photo ?? ZERO,
    invest: ps[i]!.data.invest ?? ZERO,
    liquidity: ps[i]!.data.liquidity ?? ZERO,
  }));
  const results = valid
    ? compareDecisions(
        {
          capital: pa.data.capital!,
          annualNetReturn: pa.data.ret ?? "0",
          annualCashYield: pa.data.yld ?? "0",
          stressShock: pa.data.shock ?? "0",
          car5yDepreciation: pa.data.dep ?? "0",
          photoMonthlyRoi: pa.data.roi ?? "0",
          monthlyEssentials: essentials,
        },
        scenarios,
      )
    : [];
  const chart = HORIZONS.map((y) => ({
    label: localizeDigits(`${y}`, numerals) + (y === 1 ? " سنة" : " سنوات"),
    ...Object.fromEntries(
      results.flatMap((r) => [
        [r.id, Number(r.wealth[y] / 100n)],
        [`${r.id}_h`, r.wealth[y].toString()],
      ]),
    ),
  }));

  const metric = (label: string, get: (r: (typeof results)[number]) => React.ReactNode) => (
    <tr className="border-t border-hairline">
      <th scope="row" className="py-2 text-start font-semibold text-taupe">
        {label}
      </th>
      {results.map((r) => (
        <td key={r.id} className="py-2">
          {get(r)}
        </td>
      ))}
    </tr>
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="مقارنة قراراتي"
        term="4-Scenario Decision Matrix"
        back={{ href: "/dreams", label: "أحلامي وقراراتي" }}
        intro="قارني أربع طرق لاستخدام نفس المبلغ، وشوفي أثر كل قرار على ثروتكِ ودخلكِ وأمانكِ خلال ١٠ سنوات."
      />
      <Section title="المبلغ والفرضيات">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
          <Field
            label="المبلغ المراد توزيعه"
            value={a.capital}
            onChange={(x) => setA((s) => ({ ...s, capital: x }))}
            error={pa.errors.capital}
          />
          <Field
            kind="pct"
            label="عائد استثماري سنوي صافٍ"
            value={a.ret}
            onChange={(x) => setA((s) => ({ ...s, ret: x }))}
            error={pa.errors.ret}
          />
          <Field
            kind="pct"
            label="توزيع نقدي سنوي"
            value={a.yld}
            onChange={(x) => setA((s) => ({ ...s, yld: x }))}
            error={pa.errors.yld}
          />
          <Field
            kind="pct"
            label="أسوأ صدمة"
            value={a.shock}
            onChange={(x) => setA((s) => ({ ...s, shock: x }))}
            error={pa.errors.shock}
          />
          <Field
            kind="pct"
            label="إهلاك السيارة خلال ٥ سنوات"
            value={a.dep}
            onChange={(x) => setA((s) => ({ ...s, dep: x }))}
            error={pa.errors.dep}
          />
          <Field
            kind="pct"
            label="عائد التصوير الشهري"
            value={a.roi}
            onChange={(x) => setA((s) => ({ ...s, roi: x }))}
            error={pa.errors.roi}
          />
        </div>
        <p className="mt-3 text-xs text-taupe">
          فرضيات تعليمية قابلة للتعديل، وليست توقعاً. ربح التصوير يُحسب لـ٥ سنوات كحد أقصى حتى في عمود
          العشر سنوات.
        </p>
      </Section>

      <Section title="السيناريوهات الأربعة">
        <div
          className="relative overflow-x-auto"
          tabIndex={0}
          role="region"
          aria-label="جدول السيناريوهات الأربعة"
        >
          <table className="w-full min-w-[40rem] text-sm">
            <thead>
              <tr>
                <th className="py-2 text-start text-taupe">البند</th>
                {sc.map((s, i) => (
                  <th key={s.id} className="py-2 text-start" style={{ color: COLORS[i] }}>
                    {s.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.key} className="border-t border-hairline">
                  <th scope="row" className="py-2 text-start font-semibold text-taupe">
                    {row.label}
                  </th>
                  {sc.map((s, i) => (
                    <td key={s.id} className="py-1 pe-2">
                      <Field
                        label={`${row.label} — ${s.name}`}
                        value={s[row.key]}
                        onChange={(x) =>
                          setSc((all) => all.map((z, j) => (j === i ? { ...z, [row.key]: x } : z)))
                        }
                        error={ps[i]!.errors[row.key]}
                        className="[&_label]:sr-only"
                      />
                    </td>
                  ))}
                </tr>
              ))}
              {valid &&
                metric("فحص مطابقة المبلغ", (r) =>
                  r.matchesBudget ? (
                    <Badge tone="verified">مطابق ✓</Badge>
                  ) : (
                    <Badge tone="risk">
                      فرق <Money value={r.budgetDifference} size="sm" />
                    </Badge>
                  ),
                )}
            </tbody>
          </table>
        </div>
      </Section>

      {!valid && (
        <ErrorSummary
          errors={{ ...pa.errors }}
          labels={{
            capital: "المبلغ",
            ret: "العائد",
            yld: "التوزيع",
            shock: "الصدمة",
            dep: "الإهلاك",
            roi: "عائد التصوير",
          }}
        />
      )}

      {valid && (
        <>
          {results.some((r) => !r.matchesBudget) && (
            <Notice tone="attention">
              بعض السيناريوهات لا يطابق مجموعها المبلغ — عدّليها لتكون المقارنة عادلة.
            </Notice>
          )}
          <Section title="الثروة المالية عبر الزمن">
            <div className="money h-72 w-full" dir="ltr" aria-hidden>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  accessibilityLayer={false}
                  tabIndex={-1}
                  data={chart}
                  margin={{ top: 8, right: 8, left: 8, bottom: 0 }}
                >
                  <CartesianGrid vertical={false} stroke="#E6DAC8" />
                  <XAxis
                    dataKey="label"
                    reversed
                    tick={{ fill: "#6E6367", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    orientation="right"
                    width={64}
                    tickFormatter={(n: number) =>
                      localizeDigits(`${Math.round(n / 1000)}`, numerals) + " ألف"
                    }
                    tick={{ fill: "#6E6367", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(_v, id, item) =>
                      formatMoney(
                        BigInt(
                          (item.payload as Record<string, string>)[`${String(id)}_h`] ?? "0",
                        ) as Halalas,
                        numerals,
                      ).text
                    }
                    contentStyle={{
                      direction: "rtl",
                      borderRadius: 12,
                      border: "1px solid #E6DAC8",
                    }}
                  />
                  <Legend
                    formatter={(id: string) => results.find((r) => r.id === id)?.name ?? id}
                  />
                  {results.map((r, i) => (
                    <Bar
                      key={r.id}
                      dataKey={r.id}
                      fill={COLORS[i]}
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={false}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div
              className="relative overflow-x-auto"
              tabIndex={0}
              role="region"
              aria-label="جدول الثروة المالية عبر الزمن"
            >
              <table
                className="num mt-4 w-full min-w-[40rem] text-sm"
                data-testid="compare-results"
              >
                <thead>
                  <tr>
                    <th className="py-2 text-start text-taupe">النتيجة</th>
                    {results.map((r, i) => (
                      <th key={r.id} className="py-2 text-start" style={{ color: COLORS[i] }}>
                        {r.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {HORIZONS.map((y) =>
                    metric(
                      `الثروة المالية بعد ${localizeDigits(String(y), numerals)} ${y === 1 ? "سنة" : "سنوات"}`,
                      (r) => <Money value={r.wealth[y]} size="sm" />,
                    ),
                  )}
                  {metric("الدخل الشهري (السنة ٥)", (r) => (
                    <Money value={r.monthlyIncomeY5} size="sm" />
                  ))}
                  {metric("الدخل الشهري (السنة ١٠)", (r) => (
                    <Money value={r.monthlyIncomeY10} size="sm" />
                  ))}
                  {metric("قيمة السيارة بعد ٥ سنوات", (r) => (
                    <Money value={r.carValueAfter5y} size="sm" />
                  ))}
                  {metric("ربح التصوير خلال ٥ سنوات", (r) => (
                    <Money value={r.photoProfit5y} size="sm" />
                  ))}
                  {metric("أشهر الصمود عند توقف الدخل", (r) =>
                    r.runwayMonths ? localizeDigits(r.runwayMonths.toString(), numerals) : "—",
                  )}
                  {metric("الثروة عند هبوط الأسواق", (r) => (
                    <Money value={r.crashWealth} size="sm" />
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        </>
      )}
    </div>
  );
}
