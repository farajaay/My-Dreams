"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

// Loaded on demand (next/dynamic) so Recharts stays out of the shared bundle.
export default function StressPlot({
  data,
  compact,
}: {
  data: { y: string; p10?: number; p50?: number; p90?: number }[];
  compact: (n: number) => string;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart
        accessibilityLayer={false}
        data={data}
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
  );
}
