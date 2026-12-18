"use client";

import { useState } from "react";
import { Field, parseAll, SelectField } from "@/components/ui/form";
import { Notice, PageHeader, Section, Stat } from "@/components/ui/kit";
import {
  arrivalFrom,
  CalendarExpiredError,
  latestSubmission,
  onOrAfterBusinessDay,
  type SettlementStep,
} from "@/lib/finance-engine/calendar";
import { KIT, kitCalendar } from "@/lib/finance-engine/fixtures";
import { settlementChain } from "@/lib/finance-engine/portfolio";
import { addMonthsIso, formatDateAr, todayRiyadh } from "@/lib/format/date";
import { localizeDigits } from "@/lib/format/numbers";
import { PRODUCTS } from "@/lib/market/products";
import { usePrefs } from "@/lib/prefs/store";

const CALS = {
  tadawul: kitCalendar("tadawul"),
  saudi_banks: kitCalendar("saudi_banks"),
  us_markets: kitCalendar("us_markets"),
};

export function LiquidityTool() {
  const { numerals } = usePrefs();
  const today = todayRiyadh();
  const [pid, setPid] = useState(PRODUCTS.find((x) => x.settlementType === "tadawul_t2")!.id);
  const [v, setV] = useState({ needBy: addMonthsIso(today, 1) });
  const r = parseAll({ needBy: "date" } as const, v);
  const prod = PRODUCTS.find((x) => x.id === pid)!;
  const chain = settlementChain(prod.settlementType, prod.settlementDays, CALS);

  let body: React.ReactNode = null;
  if (chain.status === "unsupported") {
    body = (
      <Notice tone="attention" title="لا نحسب هذا الموعد آلياً">
        {chain.reason === "custom_windows"
          ? "هذا المنتج يُسترد في نوافذ يحددها المُصدر. راجعي جدول النوافذ في الموقع الرسمي قبل أي التزام."
          : "لا يوجد تقويم موثّق لهذا السوق في التطبيق بعد. راجعي مدير الصندوق أو الوسيط."}
      </Notice>
    );
  } else if (r.valid && r.data.needBy) {
    const res = schedule(r.data.needBy, today, chain.chain);
    if (res.kind === "ok") {
      const { latest, now } = res;
      body = (
        <>
          {latest ? (
            <Notice
              tone={latest.tradeDate < today ? "risk" : "verified"}
              role="status"
              title="آخر موعد لتقديم طلب البيع أو الاسترداد"
            >
              {latest.tradeDate < today ? (
                "فات الموعد الآمن لهذا التاريخ — اختاري تاريخاً أبعد أو مصدر سيولة آخر."
              ) : (
                <>
                  قبل الساعة {localizeDigits(latest.cutoffLocal, numerals)} بتوقيت{" "}
                  {latest.timezone === "Asia/Riyadh" ? "الرياض" : "نيويورك"} يوم{" "}
                  <strong>{formatDateAr(latest.tradeDate, numerals)}</strong>، لتصل الفلوس بحلول{" "}
                  {formatDateAr(latest.trace.arrives, numerals)}.
                </>
              )}
            </Notice>
          ) : (
            <Notice tone="risk">لم نجد موعداً مناسباً خلال ٦٠ يوماً قبل التاريخ المطلوب.</Notice>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Stat label="لو قدّمتِ الطلب في أول يوم عمل من اليوم">
              {formatDateAr(now.arrives, numerals)}
            </Stat>
            <Stat label="مدة التسوية">
              {localizeDigits(String(prod.settlementDays), numerals)} يوم عمل • {prod.mechanicsAr}
            </Stat>
          </div>
          {latest && (
            <Section title="مسار الفلوس">
              <ol className="flex flex-col gap-2 text-sm" data-testid="settlement-trace">
                {latest.trace.steps.map((s) => (
                  <li key={s.label} className="rounded-xl bg-calc p-3">
                    <span className="font-bold">{s.label}</span>: من{" "}
                    {formatDateAr(s.starts, numerals)} إلى {formatDateAr(s.completes, numerals)}
                  </li>
                ))}
              </ol>
            </Section>
          )}
        </>
      );
    } else {
      body =
        res.kind === "expired" ? (
          <Notice tone="attention">
            التقويم الموثّق في التطبيق ينتهي في{" "}
            {formatDateAr(KIT.marketCalendars.validThrough, numerals)}. لا نحسب مواعيد بعده حتى يُحدَّث
            من تقويم تداول وساما.
          </Notice>
        ) : (
          <Notice tone="attention">اختاري تاريخاً بعد اليوم.</Notice>
        );
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        glossary="التسوية"
        title="متى أسحب فلوسي؟"
        term="Settlement Calendar"
        back={{ href: "/portfolio", label: "محفظتي وسجلّي" }}
        intro="«أحتاج مبلغاً بتاريخ معيّن» — نحسب آخر يوم لتقديم الطلب مع أيام التسوية والعطل الرسمية."
      />
      <Section title="المدخلات">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField
            label="المنتج"
            value={pid}
            onChange={setPid}
            options={PRODUCTS.map((x) => ({ value: x.id, label: x.nameAr }))}
          />
          <Field
            kind="date"
            label="أحتاج الفلوس بتاريخ"
            value={v.needBy}
            onChange={(x) => setV({ needBy: x })}
            error={r.errors.needBy}
            required
          />
        </div>
        <p className="mt-3 text-xs text-taupe">
          {KIT.marketCalendars.noteAr} التقويم صالح حتى{" "}
          {formatDateAr(KIT.marketCalendars.validThrough, numerals)}.
        </p>
      </Section>
      {body}
    </div>
  );
}

type Schedule =
  | { kind: "ok"; latest: ReturnType<typeof latestSubmission>; now: ReturnType<typeof arrivalFrom> }
  | { kind: "expired" | "past" };

function schedule(needBy: string, today: string, chain: SettlementStep[]): Schedule {
  if (needBy <= today) return { kind: "past" };
  try {
    return {
      kind: "ok",
      latest: latestSubmission(needBy, chain),
      now: arrivalFrom(onOrAfterBusinessDay(today, chain[0]!.calendar), chain),
    };
  } catch (e) {
    if (e instanceof CalendarExpiredError) return { kind: "expired" };
    return { kind: "past" };
  }
}
