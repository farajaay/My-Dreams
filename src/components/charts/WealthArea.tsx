"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { halalas } from "@/lib/finance-engine/money";
import { formatMoney, localizeDigits, type NumeralSystem } from "@/lib/format/numbers";

export interface WealthDatum {
  m: number;
  label: string;
  sar: number;
  h: string;
}

/** Recharts part of WealthChart, loaded lazily so it never delays first paint. */
export default function WealthArea({
  data,
  numerals,
}: {
  data: WealthDatum[];
  numerals: NumeralSystem;
}) {
  const compact = (n: number) =>
    localizeDigits(n >= 1000 ? `${Math.round(n / 1000)}` : `${n}`, numerals) +
    (n >= 1000 ? " ألف" : "");
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart
        accessibilityLayer={false}
        tabIndex={-1}
        data={data}
        margin={{ top: 10, right: 8, bottom: 0, left: 8 }}
      >
        <defs>
          <linearGradient id="wealthFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4A2036" stopOpacity={0.85} />
            <stop offset="100%" stopColor="#C9A66B" stopOpacity={0.25} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#E6DAC8" strokeDasharray="0" />
        <XAxis
          dataKey="label"
          reversed
          interval={5}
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
          domain={["auto", "auto"]}
        />
        <Tooltip
          formatter={(_v, _n, item) => [
            formatMoney(halalas(BigInt((item.payload as { h: string }).h)), numerals).text,
            "متوقّع",
          ]}
          labelStyle={{ fontFamily: "var(--font-display)", color: "#2B2326" }}
          contentStyle={{ direction: "rtl", borderRadius: 12, border: "1px solid #E6DAC8" }}
        />
        <Area
          type="monotone"
          dataKey="sar"
          stroke="#C9A66B"
          strokeWidth={2.5}
          fill="url(#wealthFill)"
          dot={false}
          activeDot={{ r: 5, fill: "#C9A66B" }}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
