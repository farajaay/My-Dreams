"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { AllocationDonut, type Slice } from "@/components/charts/AllocationDonut";
import { WealthChart } from "@/components/charts/WealthChart";
import {
  IconCheck,
  IconCoins,
  IconLeaf,
  IconShield,
  IconSparkle,
  IconTrend,
} from "@/components/ui/icons";
import { Bar, btn, VaultGate } from "@/components/ui/kit";
import { Money } from "@/components/ui/Money";
import { DREAM_CATEGORY_AR } from "@/lib/finance-engine/dreams";
import type { Halalas } from "@/lib/finance-engine/money";
import type { Overview } from "@/lib/finance-engine/overview";
import { monthsAr } from "@/lib/format/date";
import { formatInteger, formatPercent, localizeDigits } from "@/lib/format/numbers";
import { usePrefs } from "@/lib/prefs/store";
import { useOverview } from "@/lib/vault/useOverview";

function KpiCard({
  title,
  icon,
  children,
  footer,
  href,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
  footer: ReactNode;
  href?: string;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-base font-bold whitespace-nowrap text-ink">{title}</h2>
        <span className="text-champagne">{icon}</span>
      </div>
      <div className="text-plum">{children}</div>
      <p className="text-sm text-taupe">{footer}</p>
    </>
  );
  return href ? (
    <Link
      href={href}
      className="card flex flex-col gap-2 p-5 transition-shadow hover:shadow-[var(--shadow-lift)]"
    >
      {body}
    </Link>
  ) : (
    <article className="card flex flex-col gap-2 p-5">{body}</article>
  );
}

const NotEntered = () => (
  <p className="font-[family-name:var(--font-display)] text-xl font-bold text-taupe">
    غير مُدخل بعد
  </p>
);
const Amount = ({ v }: { v: Halalas | null }) =>
  v === null ? <NotEntered /> : <Money value={v} size="hero" />;

const SLICE_META: Record<Overview["allocation"][number]["key"], { label: string; color: string }> =
  {
    invested: { label: "استثمارات قائمة", color: "#4A2036" },
    dreams: { label: "محجوز لأحلامي", color: "#C9A66B" },
    emergency: { label: "احتياطي الأمان", color: "#8C4A64" },
    wallet: { label: "صندوق دلعي", color: "#D9A3B8" },
    free: { label: "نقد حر", color: "#B9AEB2" },
    gold: { label: "ذهب ومجوهرات", color: "#1E5C47" },
  };

export function HomeDashboard() {
  const st = useOverview();
  const { numerals, mode } = usePrefs();
  if (st.status !== "ready") return <VaultGate loading>{null}</VaultGate>;
  const { overview: o, guidance: g, doc } = st;
  const onboarded = doc.onboarding.completedAt !== null;
  const slices: Slice[] = o.allocation.map((a) => ({
    key: a.key,
    value: a.value,
    ...SLICE_META[a.key],
  }));
  const pct = (
    doc.profile.assumedAnnualReturn ? Number(doc.profile.assumedAnnualReturn) * 100 : 0
  ).toString();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="sr-only">لوحتي</h1>

      {!onboarded && (
        <section className="card flex flex-col gap-3 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <p className="font-[family-name:var(--font-editorial)] text-2xl text-plum">
              أهلاً بكِ في مساحتكِ الخاصة
            </p>
            <p className="mt-1 max-w-2xl text-taupe">
              خمس خطوات هادئة، وكل شيء يبقى على جهازكِ فقط. ما لا تُدخلينه يظهر «غير مُدخل بعد» — وهذا
              يختلف عن الصفر.
            </p>
          </div>
          <Link href="/start" className={btn.primary}>
            ابدئي الخطوات الخمس
          </Link>
        </section>
      )}

      <section
        aria-label="أرقامي الرئيسية"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard title="ثروتي اليوم" icon={<IconTrend />} footer="إجمالي الأصول والنقد بعد الديون">
          <Amount v={o.netWorth} />
        </KpiCard>
        <KpiCard title="فلوسي المستثمرة" icon={<IconCoins />} footer="صكوك، أسهم، وصناديق مرابحة">
          <Amount v={o.invested} />
        </KpiCard>
        <KpiCard
          title="احتياطي الأمان"
          icon={<IconShield />}
          footer={
            o.emergencyTarget === null ? (
              "حدّدي مصاريفكِ وعدد أشهر الأمان"
            ) : o.emergencyFull ? (
              <span className="text-emerald">
                مغطّى بالكامل — أمان {monthsAr(doc.profile.emergencyMonths ?? 0, numerals)}
              </span>
            ) : (
              <span className="text-terracotta">
                يغطي {formatInteger(o.emergencyMonthsCovered ?? 0, numerals)} من{" "}
                {formatInteger(doc.profile.emergencyMonths ?? 0, numerals)} أشهر
              </span>
            )
          }
        >
          <Amount v={doc.profile.confirmedCash === null ? null : o.emergencyHeld} />
        </KpiCard>
        <KpiCard
          title="صندوق دلعي"
          icon={<IconSparkle />}
          footer="متاح لاستمتاعكِ ومشترياتكِ الخاصة"
          href="/dreams/wallet"
        >
          <Amount v={o.wallet ? o.wallet.availableNow : null} />
        </KpiCard>
      </section>

      {mode === "deep" && o.netWorth !== null && (
        <section
          aria-label="كيف حُسبت ثروتي؟"
          className="rounded-[var(--radius-card)] border border-hairline bg-calc p-5 text-sm"
        >
          <h2 className="mb-2 text-base font-bold">كيف حُسبت ثروتي اليوم؟</h2>
          <p className="text-taupe">
            النقد المؤكد يُقسم مرة واحدة فقط بهذا الترتيب: احتياطي الأمان أولاً (
            <Money value={o.emergencyHeld} size="sm" />
            )، ثم رصيد صندوق دلعي (
            <Money value={o.walletHeld} size="sm" />
            )، ثم حجوزات الأحلام حسب الأولوية (<Money value={o.dreamsReserved} size="sm" />
            )، والباقي نقد حر (<Money value={o.freeCash} size="sm" />
            ). تُضاف الاستثمارات والذهب وتُطرح الديون. لا يُعدّ أي ريال مرتين.
          </p>
        </section>
      )}

      {o.netWorth !== null && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_1fr]">
          <section aria-labelledby="growth-h" className="card p-5 sm:p-6">
            <h2 id="growth-h" className="mb-1 text-lg font-bold">
              تطوّر ثروتي ونمو الأصول
            </h2>
            <p className="mb-3 text-xs text-taupe">
              توقّع لـ٢٤ شهراً — لا يوجد سجل تاريخي بعد، ولن نخترعه.
            </p>
            <WealthChart
              points={o.projection}
              asOf={st.asOf}
              caption={`افتراض: عائد ${localizeDigits(pct, numerals)}٪ سنوياً على الاستثمارات فقط، والنقد والادخار الشهري بلا عائد. ليس وعداً بأي نتيجة.`}
            />
          </section>
          <section aria-labelledby="alloc-h" className="card p-5 sm:p-6">
            <h2 id="alloc-h" className="mb-4 text-lg font-bold">
              توزيع ثروتي وأصولي
            </h2>
            <AllocationDonut slices={slices} centerLabel="توزيع ثروتي" />
          </section>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section aria-labelledby="dreams-h" className="card p-5 sm:p-6">
          <div className="mb-2 flex items-center justify-between gap-3">
            <h2 id="dreams-h" className="text-lg font-bold">
              معرض أحلامي وأهدافي
            </h2>
            <Link href="/dreams" className={btn.ghost}>
              كل أحلامي
            </Link>
          </div>
          {o.dreams.length === 0 ? (
            <p className="py-6 text-center text-taupe">
              لم تضيفي حلماً بعد.{" "}
              <Link href="/dreams" className="font-semibold text-rosewood underline">
                أضيفي أول حلم
              </Link>
            </p>
          ) : (
            <ul className="divide-y divide-hairline">
              {o.dreams.slice(0, 4).map((d) => (
                <li
                  key={d.dream.id}
                  className="grid grid-cols-1 gap-2 py-4 sm:grid-cols-[1.2fr_1fr_1.4fr] sm:items-center sm:gap-4"
                >
                  <div>
                    <p className="font-bold text-ink">{d.dream.name}</p>
                    <p className="text-xs text-taupe">
                      {DREAM_CATEGORY_AR[d.dream.category]} • الموعد:{" "}
                      {d.monthsLeft > 0 ? `بعد ${monthsAr(d.monthsLeft, numerals)}` : "حان الموعد"}
                    </p>
                  </div>
                  <p className="text-sm text-taupe">
                    <Money value={d.reservedActual} size="sm" className="text-ink" /> من{" "}
                    <Money value={d.dream.target} size="sm" />
                  </p>
                  <div className="flex items-center gap-3">
                    <Bar value={d.progress} label={`تقدّم ${d.dream.name}`} />
                    <span className="num w-12 text-left text-sm font-semibold text-rosewood">
                      {d.progress ? formatPercent(d.progress, numerals, 0) : "—"}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="whisper-h"
          className="relative overflow-hidden rounded-[var(--radius-card)] border border-hairline bg-petal p-5 ps-7 sm:p-6 sm:ps-8"
        >
          <span aria-hidden className="absolute inset-y-0 start-0 w-1.5 bg-rosewood" />
          <h2 id="whisper-h" className="mb-2 flex items-center gap-2 text-lg font-bold">
            <IconLeaf className="text-champagne" /> همسة مالية
          </h2>
          <p className="text-ink">{g.whisper}</p>
          <h3 className="mt-5 mb-2 text-base font-bold">وش أسوي اليوم؟</h3>
          <ul className="flex flex-col gap-2">
            {g.actions.map((a) => (
              <li key={a.text} className="flex items-start gap-2 text-ink">
                {a.tone === "calm" ? (
                  <IconCheck className="mt-0.5 shrink-0 text-emerald" />
                ) : (
                  <span
                    aria-hidden
                    className={`mt-2 h-2 w-2 shrink-0 rounded-full ${a.tone === "risk" ? "bg-crimson" : "bg-terracotta"}`}
                  />
                )}
                {a.href ? (
                  <Link
                    href={a.href}
                    className="underline decoration-champagne underline-offset-4 hover:text-plum"
                  >
                    {a.text}
                  </Link>
                ) : (
                  <span>{a.text}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
