"use client";

import { useState } from "react";
import { ErrorSummary, Field, parseAll } from "@/components/ui/form";
import {
  Badge,
  Notice,
  PageHeader,
  Section,
  Stat,
  VaultGate,
  type Tone,
} from "@/components/ui/kit";
import { Money } from "@/components/ui/Money";
import { sub, sum, ZERO } from "@/lib/finance-engine/money";
import { assessPurchase, type PurchaseAssessment } from "@/lib/finance-engine/purchase";
import { addMonthsIso, formatDateAr, monthsAr } from "@/lib/format/date";
import { usePrefs } from "@/lib/prefs/store";
import { useOverview } from "@/lib/vault/useOverview";

const SPEC = {
  price: "money",
  months: "int",
  down: "money",
  financeCost: "money",
  monthlyCost: "money",
  resale: "money",
  altReturn: "pct",
  incomeYield: "pct",
} as const;
const LABELS = {
  price: "السعر النقدي",
  months: "مدة التمويل بالأشهر",
  down: "الدفعة الأولى",
  financeCost: "تكلفة التمويل الكاملة",
  monthlyCost: "تكاليف شهرية للتملك",
  resale: "قيمة إعادة البيع بعد ٥ سنوات",
  altReturn: "عائد بديل سنوي",
  incomeYield: "توزيع دخل سنوي محتمل",
};

const VERDICT: Record<PurchaseAssessment["verdict"], { tone: Tone; text: string }> = {
  affordable: { tone: "verified", text: "تقدرين عليها اليوم دون المساس باحتياطيكِ أو أحلامكِ." },
  affordable_with_delays: {
    tone: "attention",
    text: "تقدرين عليها، لكنها تؤخر بعض أحلامكِ — راجعي القائمة بهدوء.",
  },
  risks_emergency_reserve: {
    tone: "risk",
    text: "شراؤها الآن يأخذ من احتياطي الأمان. الأهدأ: الانتظار أو خفض السعر.",
  },
  not_affordable: { tone: "risk", text: "الشراء يتجاوز ميزانيتكِ. راجعي الدفعة والفائض الشهري." },
};

export function AffordTool() {
  const st = useOverview();
  const { numerals } = usePrefs();
  const [name, setName] = useState("");
  const [v, setV] = useState({
    price: "",
    months: "0",
    down: "",
    financeCost: "",
    monthlyCost: "",
    resale: "",
    altReturn: "",
    incomeYield: "4",
  });
  // Static header renders on the server, so it paints before the vault opens (LCP).
  const header = (
    <PageHeader
      title="هل أقدر أشتريها؟"
      term="Purchase Impact Simulator"
      back={{ href: "/dreams", label: "أحلامي وقراراتي" }}
      intro="اكتبي سعر أي شيء تفكرين فيه، ونريكِ بهدوء أثره على أمانكِ ودخلكِ وكل حلم من أحلامكِ."
    />
  );
  if (st.status !== "ready")
    return (
      <div className="flex flex-col gap-6">
        {header}
        <VaultGate loading>{null}</VaultGate>
      </div>
    );
  const { doc, overview: o } = st;
  const p = doc.profile;
  const set = (k: keyof typeof v) => (x: string) => setV((s) => ({ ...s, [k]: x }));
  const r = parseAll(SPEC, v);

  const missing: string[] = [];
  if (p.confirmedCash === null) missing.push("النقد المؤكد");
  if (o.emergencyTarget === null) missing.push("المصاريف الأساسية وأشهر الأمان");
  if (p.monthlyIncome === null) missing.push("الدخل الشهري");
  if (p.monthlyCommitments === null) missing.push("الالتزامات الشهرية");
  if (p.monthlyEnjoyment === null) missing.push("ميزانية الدلع");
  const surplus =
    p.monthlyIncome === null
      ? null
      : sub(
          p.monthlyIncome,
          sum([
            p.monthlyEssentials ?? ZERO,
            p.monthlyCommitments ?? ZERO,
            p.monthlyEnjoyment ?? ZERO,
            ...o.dreams.map((d) => d.dream.plannedMonthly),
          ]),
        );

  const financed = (r.data.months ?? 0) > 0;
  const errors: Record<string, string | undefined> = { ...r.errors };
  if (r.data.price === null || r.data.price <= 0n) errors.price = "السعر مطلوب";
  if (financed && (r.data.down ?? ZERO) > (r.data.price ?? ZERO))
    errors.down = "الدفعة أكبر من السعر";
  if (financed && r.data.financeCost === null && !errors.financeCost)
    errors.financeCost = "أدخلي تكلفة التمويل أو صفراً إذا كان بلا تكلفة";
  const ready = missing.length === 0 && Object.values(errors).every((e) => !e) && surplus !== null;

  const a = ready
    ? assessPurchase(
        {
          price: r.data.price!,
          financingMonths: r.data.months ?? 0,
          downPayment: r.data.down ?? ZERO,
          financingCost: financed ? (r.data.financeCost ?? ZERO) : ZERO,
          monthlyOwnershipCost: r.data.monthlyCost ?? ZERO,
          resaleAfter5y: r.data.resale ?? ZERO,
          alternativeAnnualReturn: r.data.altReturn ?? p.assumedAnnualReturn,
          incomeYield: r.data.incomeYield ?? "0",
        },
        {
          confirmedCash: sub(p.confirmedCash!, o.walletHeld), // her enjoyment money is never used here
          emergencyReserveTarget: o.emergencyTarget!,
          monthlySurplus: surplus!,
          dreams: o.dreams.map((d) => ({ ...d.dream, reserved: d.reservedActual })),
        },
      )
    : null;

  return (
    <div className="flex flex-col gap-6">
      {header}
      <Section title="القطعة">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field
            kind="text"
            label="اسم القطعة"
            value={name}
            onChange={setName}
            placeholder="مثلاً: عدسة جديدة"
          />
          <Field
            label={LABELS.price}
            value={v.price}
            onChange={set("price")}
            error={v.price ? errors.price : undefined}
          />
          <Field
            kind="int"
            label={LABELS.months}
            value={v.months}
            onChange={set("months")}
            suffix="شهر"
            hint="صفر = نقداً"
            error={r.errors.months}
          />
          {financed && (
            <Field label={LABELS.down} value={v.down} onChange={set("down")} error={errors.down} />
          )}
          {financed && (
            <Field
              label={LABELS.financeCost}
              value={v.financeCost}
              onChange={set("financeCost")}
              error={errors.financeCost}
            />
          )}
          <Field
            label={LABELS.monthlyCost}
            value={v.monthlyCost}
            onChange={set("monthlyCost")}
            hint="تأمين، صيانة، اشتراكات…"
            error={r.errors.monthlyCost}
          />
          <Field
            label={LABELS.resale}
            value={v.resale}
            onChange={set("resale")}
            error={r.errors.resale}
          />
          <Field
            kind="pct"
            label={LABELS.altReturn}
            value={v.altReturn}
            onChange={set("altReturn")}
            placeholder={String(Number(p.assumedAnnualReturn) * 100)}
            error={r.errors.altReturn}
          />
          <Field
            kind="pct"
            label={LABELS.incomeYield}
            value={v.incomeYield}
            onChange={set("incomeYield")}
            error={r.errors.incomeYield}
          />
        </div>
      </Section>

      {missing.length > 0 && (
        <Notice tone="attention" title="نحتاج هذه الأرقام قبل أي حكم">
          {missing.join("، ")} — أكمليها من خطوات البداية.
        </Notice>
      )}
      {v.price !== "" && <ErrorSummary errors={errors} labels={LABELS} />}

      {a && (
        <>
          <Notice
            tone={VERDICT[a.verdict].tone}
            role="status"
            title={name ? `«${name}»` : undefined}
          >
            {VERDICT[a.verdict].text}
          </Notice>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="تحتاجين اليوم">
              <Money value={a.immediateNeed} size="md" />
            </Stat>
            <Stat label="ميزانية حرة اليوم">
              <Money value={a.freeBudget} size="md" />
            </Stat>
            <Stat
              label="من حجوزات الأحلام"
              tone={a.takenFromReservations > 0n ? "attention" : undefined}
            >
              <Money value={a.takenFromReservations} size="md" />
            </Stat>
            <Stat label="احتياطي الأمان" tone={a.reserveSafe ? "verified" : "risk"}>
              {a.reserveSafe ? (
                "سليم بالكامل ✓"
              ) : (
                <>
                  ينقص <Money value={a.takenFromEmergency} size="sm" />
                </>
              )}
            </Stat>
            <Stat label="تكلفة شهرية مع القسط">
              <Money value={a.monthlyCost} size="md" />
            </Stat>
            <Stat label="فائضكِ الشهري الحالي">
              <Money value={surplus!} size="md" />
            </Stat>
            <Stat label="نقص الدخل الاستثماري الشهري">
              <Money value={a.monthlyIncomeReduction} size="md" />
            </Stat>
            <Stat label="أثرها على ثروتكِ بعد ٥ سنوات">
              <Money value={a.fiveYearNetWorthImpact} size="md" />
            </Stat>
          </div>
          {(r.data.months ?? 0) > 60 && (
            <p>يشمل الأثر كامل الأقساط المتبقية بعد السنة الخامسة دون خصم للسداد المبكر.</p>
          )}
          {a.monthlyExcessOverSurplus > 0n && (
            <Notice tone="attention">
              التكلفة الشهرية أكبر من فائضكِ بـ{" "}
              <Money value={a.monthlyExcessOverSurplus} size="sm" />.
              راجعي التكلفة قبل الالتزام.
            </Notice>
          )}
          <Section title="أثرها على كل حلم (حسب أولويتكِ)">
            <ul className="divide-y divide-hairline">
              {a.dreams.map((d) => {
                const dream = o.dreams.find((x) => x.dream.id === d.id)?.dream;
                return (
                  <li
                    key={d.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3"
                    data-testid="impact-row"
                  >
                    <span className="font-semibold">{d.name}</span>
                    <span className="flex flex-wrap items-center gap-2 text-sm">
                      {d.takenFromReservation > 0n && (
                        <span className="text-taupe">
                          يُستخدم من حجزه <Money value={d.takenFromReservation} size="sm" />
                        </span>
                      )}
                      {d.delayMonths === null ? (
                        <Badge tone="risk">لا يلحق بخطته الشهرية — يحتاج مراجعة</Badge>
                      ) : d.delayMonths === 0 ? (
                        <Badge tone="verified">دون تأخير ✓</Badge>
                      ) : (
                        <Badge tone="attention">
                          يتأخر {monthsAr(d.delayMonths, numerals)}
                          {dream
                            ? ` • الموعد الجديد ${formatDateAr(addMonthsIso(dream.deadline, d.delayMonths), numerals)}`
                            : ""}
                        </Badge>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
            {a.dreams.length === 0 && <p className="text-taupe">لا توجد أحلام نشطة لنحسب أثرها.</p>}
          </Section>
          <p className="text-xs text-taupe">
            الترتيب: النقد الحر أولاً، ثم حجوزات الأحلام الأقل أولوية، واحتياطي الأمان آخر شيء. رصيد
            صندوق دلعي لا يُستخدم هنا أبداً.
          </p>
        </>
      )}
    </div>
  );
}
