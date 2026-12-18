"use client";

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
import type { Halalas } from "@/lib/finance-engine/money";
import { formatMoney, localizeDigits, type NumeralSystem } from "@/lib/format/numbers";

const COLORS = ["#4A2036", "#8C4A64", "#C9A66B", "#1E5C47"];

// Loaded on demand (next/dynamic) so Recharts stays out of the shared bundle.
export default function ComparePlot({
  chart,
  results,
  numerals,
}: {
  chart: Record<string, string | number>[];
  results: { id: string; name: string }[];
  numerals: NumeralSystem;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        accessibilityLayer={false}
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
              BigInt((item.payload as Record<string, string>)[`${String(id)}_h`] ?? "0") as Halalas,
              numerals,
            ).text
          }
          contentStyle={{
            direction: "rtl",
            borderRadius: 12,
            border: "1px solid #E6DAC8",
          }}
        />
        <Legend formatter={(id: string) => results.find((r) => r.id === id)?.name ?? id} />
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
  );
}
