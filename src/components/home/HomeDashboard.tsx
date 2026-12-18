"use client";

import type { ReactNode } from "react";
import { DEMO_VAULT, CATEGORY_LABELS } from "@/data/demo-vault";
import { summarize } from "@/lib/finance-engine/summary";
import { formatInteger, formatPercent } from "@/lib/format/numbers";
import { usePrefs } from "@/lib/prefs/store";
import { Money } from "@/components/ui/Money";
import {
  IconCheck,
  IconCoins,
  IconLeaf,
  IconShield,
  IconSparkle,
  IconTrend,
} from "@/components/ui/icons";

function KpiCard({
  title,
  icon,
  children,
  footer,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <article className="card flex flex-col gap-2 p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-base font-bold whitespace-nowrap text-ink">{title}</h2>
        <span className="text-champagne">{icon}</span>
      </div>
      <div className="text-plum">{children}</div>
      <p className="text-sm text-taupe">{footer}</p>
    </article>
  );
}

function NotEntered() {
  return (
    <p className="font-[family-name:var(--font-display)] text-xl font-bold text-taupe">
      غير مُدخل بعد
    </p>
  );
}

export function HomeDashboard() {
  const { vault, numerals, mode } = usePrefs();

  if (vault === "personal") return <PersonalEmpty />;

  const s = summarize(DEMO_VAULT);
  return (
    <div className="flex flex-col gap-6">
      <h1 className="sr-only">لوحتي</h1>

      <section
        aria-label="أرقامي الرئيسية"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard title="ثروتي اليوم" icon={<IconTrend />} footer="إجمالي الأصول والنقد">
          <div className="flex flex-wrap items-center gap-2">
            <Money value={s.netWorth} size="hero" />
            {s.monthChange && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sage px-2.5 py-1 text-xs font-semibold text-emerald">
                <IconTrend width={14} height={14} />
                <span className="num">{formatPercent(s.monthChange, numerals)}</span> هذا الشهر
              </span>
            )}
          </div>
        </KpiCard>
        <KpiCard title="فلوسي المستثمرة" icon={<IconCoins />} footer="صكوك، أسهم، وصناديق مرابحة">
          <Money value={s.invested} size="hero" />
        </KpiCard>
        <KpiCard
          title="احتياطي الأمان"
          icon={<IconShield />}
          footer={
            s.reserveMonths !== null ? (
              <>مغطّى بالكامل — أمان {formatInteger(s.reserveMonths, numerals)} أشهر</>
            ) : (
              "حدّدي مصاريفكِ الأساسية لنحسب الأشهر"
            )
          }
        >
          <Money value={s.emergencyReserve} size="hero" />
        </KpiCard>
        <KpiCard title="صندوق دلعي" icon={<IconSparkle />} footer="متاح لاستمتاعكِ ومشترياتكِ الخاصة">
          <Money value={s.enjoymentWallet} size="hero" />
        </KpiCard>
      </section>

      {mode === "deep" && (
        <section
          aria-label="كيف حُسبت ثروتي؟"
          className="rounded-[var(--radius-card)] border border-hairline bg-calc p-5 text-sm"
        >
          <h2 className="mb-2 text-base font-bold">كيف حُسبت ثروتي اليوم؟</h2>
          <p className="text-taupe">
            مجموع أربع سلال منفصلة لا تتداخل: المستثمر + احتياطي الأمان + صندوق دلعي + الذهب
            والمجوهرات. مبالغ الأحلام محجوزة داخل هذه السلال، لذلك لا تُضاف مرة ثانية. التغيّر الشهري
            مقارنة بلقطة الشهر الماضي (<Money value={DEMO_VAULT.priorMonthNetWorth} size="sm" />
            ).
          </p>
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section aria-labelledby="dreams-h" className="card p-5 sm:p-6">
          <h2 id="dreams-h" className="mb-4 text-lg font-bold">
            معرض أحلامي وأهدافي
          </h2>
          <ul className="divide-y divide-hairline">
            {DEMO_VAULT.dreams.map((d) => {
              const p = s.dreams.find((x) => x.id === d.id)?.progress ?? null;
              const pct = p ? Number(p.times(100).toFixed(0)) : 0;
              return (
                <li
                  key={d.id}
                  className="grid grid-cols-1 gap-2 py-4 sm:grid-cols-[1.2fr_1fr_1.4fr] sm:items-center sm:gap-4"
                >
                  <div>
                    <p className="font-bold text-ink">{d.name}</p>
                    <p className="text-xs text-taupe">
                      {CATEGORY_LABELS[d.category]} · الموعد: {d.dueLabel}
                    </p>
                  </div>
                  <p className="text-sm text-taupe">
                    <Money value={d.funded} size="sm" className="text-ink" /> من{" "}
                    <Money value={d.target} size="sm" />
                  </p>
                  <div className="flex items-center gap-3">
                    <div
                      role="progressbar"
                      aria-label={`تقدّم ${d.name}`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={pct}
                      className="h-2.5 flex-1 overflow-hidden rounded-full bg-calc"
                    >
                      <div
                        className="h-full rounded-full bg-gradient-to-l from-champagne to-rosewood"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="num w-12 text-left text-sm font-semibold text-rosewood">
                      {p ? formatPercent(p, numerals, 0) : "—"}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section
          aria-labelledby="whisper-h"
          className="relative overflow-hidden rounded-[var(--radius-card)] border border-hairline bg-petal p-5 ps-7 sm:p-6 sm:ps-8"
        >
          <span aria-hidden className="absolute inset-y-0 start-0 w-1.5 bg-rosewood" />
          <h2 id="whisper-h" className="mb-2 flex items-center gap-2 text-lg font-bold">
            <IconLeaf className="text-champagne" /> همسة مالية
          </h2>
          <p className="text-ink">
            تذكّري أن الاستثمار رحلة تراكمية تصنع حرية الغد، مع الحفاظ على متعة الحاضر.
          </p>
          <h3 className="mt-5 mb-2 text-base font-bold">وش أسوي اليوم؟</h3>
          <p className="flex items-start gap-2 text-ink">
            <IconCheck className="mt-0.5 shrink-0 text-emerald" />
            لا تحتاجين لاتخاذ أي إجراء استثماري اليوم — خطتكِ تسير بهدوء.
          </p>
        </section>
      </div>

      <p className="text-center text-xs text-taupe">
        الرسوم البيانية لتطوّر الثروة وتوزيع الأصول تصل في المرحلة الثالثة، ولن نعرض تاريخاً غير
        موجود.
      </p>
    </div>
  );
}

function PersonalEmpty() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="sr-only">لوحتي — مساحتي الخاصة</h1>
      <section className="card p-6 sm:p-8">
        <p className="font-[family-name:var(--font-editorial)] text-2xl text-plum">
          أهلاً بكِ في مساحتكِ الخاصة
        </p>
        <p className="mt-2 max-w-2xl text-taupe">
          هذه الخزنة فارغة ومحفوظة على جهازكِ فقط. لا شيء يُرسل لأي خادم. معالج البداية الهادئ (خمس
          خطوات) يصل في المرحلة الثالثة؛ وإلى ذلك الحين تبقى كل الأرقام «غير مُدخلة بعد» — وهذا يختلف
          عن الصفر.
        </p>
      </section>
      <section
        aria-label="أرقامي الرئيسية"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {[
          ["ثروتي اليوم", <IconTrend key="t" />],
          ["فلوسي المستثمرة", <IconCoins key="c" />],
          ["احتياطي الأمان", <IconShield key="s" />],
          ["صندوق دلعي", <IconSparkle key="k" />],
        ].map(([title, icon]) => (
          <KpiCard
            key={title as string}
            title={title as string}
            icon={icon}
            footer="لم تُدخلي هذا الرقم بعد"
          >
            <NotEntered />
          </KpiCard>
        ))}
      </section>
    </div>
  );
}
