"use client";

import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { shareOf, sum, type Halalas } from "@/lib/finance-engine/money";
import { formatPercent } from "@/lib/format/numbers";
import { usePrefs } from "@/lib/prefs/store";
import { Money } from "@/components/ui/Money";

export interface Slice {
  key: string;
  label: string;
  value: Halalas;
  color: string;
}

export function AllocationDonut({ slices, centerLabel }: { slices: Slice[]; centerLabel: string }) {
  const { numerals } = usePrefs();
  const total = sum(slices.map((s) => s.value));
  const data = slices.map((s) => ({ ...s, n: Number(s.value / 100n) }));
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row-reverse sm:justify-between">
      <div className="relative h-44 w-44 shrink-0" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart accessibilityLayer={false}>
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
              rootTabIndex={-1}
              startAngle={90}
              endAngle={-270}
            >
              {data.map((d) => (
                <Cell key={d.key} fill={d.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <span className="absolute inset-0 grid place-items-center text-center font-[family-name:var(--font-display)] text-sm font-bold text-plum">
          {centerLabel}
        </span>
      </div>
      <ul className="flex w-full flex-col gap-2 text-sm" aria-label="توزيع الأصول">
        {slices.map((s) => {
          const sh = shareOf(s.value, total);
          return (
            <li key={s.key} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="h-3 w-3 rounded-full"
                  style={{ background: s.color }}
                />
                {s.label}
                <span className="num text-taupe">
                  ({sh ? formatPercent(sh, numerals, 0) : "—"})
                </span>
              </span>
              <Money value={s.value} size="sm" />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
