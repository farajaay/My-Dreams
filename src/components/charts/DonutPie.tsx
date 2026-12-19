"use client";

import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";

/** Recharts part of AllocationDonut, loaded lazily so it never delays first paint. */
export default function DonutPie({ data }: { data: { key: string; color: string; n: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart accessibilityLayer={false} tabIndex={-1}>
        <Pie
          data={data}
          dataKey="n"
          nameKey="label"
          innerRadius="62%"
          outerRadius="100%"
          paddingAngle={1.5}
          stroke="#FFFFFF"
          strokeWidth={2}
          isAnimationActive={false}
          startAngle={90}
          endAngle={-270}
        >
          {data.map((d) => (
            <Cell key={d.key} fill={d.color} />
          ))}
        </Pie>
      </PieChart>
    </ResponsiveContainer>
  );
}
