"use client";

import { useState } from "react";
import { Field, parseAll } from "@/components/ui/form";
import { Badge, btn, Notice, PageHeader, Section, Stat, VaultGate } from "@/components/ui/kit";
import { Money } from "@/components/ui/Money";
import { D } from "@/lib/finance-engine/decimal";
import { add, sub, sum } from "@/lib/finance-engine/money";
import { FX_USD_SAR, type PriceStatus } from "@/lib/finance-engine/portfolio";
import type { XirrResult } from "@/lib/finance-engine/xirr";
import { formatDateAr, todayRiyadh } from "@/lib/format/date";
import { formatPercent, localizeDigits } from "@/lib/format/numbers";
import { REFRESH_MESSAGE, refreshQuotes } from "@/lib/market/client";
import { symbolLabel } from "@/lib/market/products";
import { SYMBOLS } from "@/lib/market/symbols";
import { usePrefs, type VaultId } from "@/lib/prefs/store";
import { manualQuote, saveQuote, syncInvestments } from "@/lib/vault/portfolio";
import { STALE_HOURS, usePortfolio } from "@/lib/vault/usePortfolio";

export const PRICE_STATUS: Record<
  PriceStatus,
  { tone: "verified" | "attention" | "risk"; text: string }
> = {
  fresh: { tone: "verified", text: "محدّث" },
  stale: { tone: "attention", text: "قديم" },
  missing: { tone: "risk", text: "لا يوجد سعر" },
  fx_missing: { tone: "risk", text: "يحتاج سعر صرف" },
};

const XIRR_REASON: Record<Extract<XirrResult, { status: "unavailable" }>["reason"], string> = {
  too_few_flows: "يحتاج إيداعاً واحداً على الأقل.",
  same_sign: "لا يمكن حسابه دون إيداع وقيمة حالية.",
  unsorted: "التواريخ غير مرتبة.",
  multiple_roots: "للتدفقات أكثر من حل رياضي — لا نعرض رقماً مضللاً.",
  no_root: "لا يوجد حل رياضي لهذه التدفقات.",
};

function ManualPrice({
  id,
  symbol,
  currency,
}: {
  id: VaultId;
  symbol: string;
  currency: "SAR" | "USD";
}) {
  const [v, setV] = useState({ price: "", date: todayRiyadh() });
  const [msg, setMsg] = useState<string | null>(null);
  const r = parseAll({ price: "decimal", date: "date" } as const, v);
  const label =
    symbol === FX_USD_SAR
      ? "ريال لكل دولار"
      : currency === "USD"
        ? "السعر بالدولار"
        : "سعر الوحدة بالريال";
  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!r.valid || !r.data.price || !r.data.date || new D(r.data.price).lte(0)) {
          setMsg("اكتبي سعراً أكبر من صفر وتاريخه.");
          return;
        }
        void saveQuote(id, manualQuote(symbol, r.data.price, r.data.date, currency)).then(() => {
          setMsg("حُفظ السعر مع تاريخه ✓");
          setV({ price: "", date: todayRiyadh() });
        });
      }}
    >
      <Field
        kind="decimal"
        label={`${label} — ${symbolLabel(symbol)}`}
        value={v.price}
        onChange={(x) => setV((s) => ({ ...s, price: x }))}
        suffix={currency === "USD" && symbol !== FX_USD_SAR ? "$" : "ر.س"}
        className="min-w-48"
      />
      <Field
        kind="date"
        label="بتاريخ"
        value={v.date}
        onChange={(x) => setV((s) => ({ ...s, date: x }))}
      />
      <button type="submit" className={btn.secondary}>
        حفظ السعر
      </button>
      {msg && (
        <p role="status" className="w-full text-sm text-taupe">
          {msg}
        </p>
      )}
    </form>
  );
}

export function HoldingsTool() {
  const p = usePortfolio();
  const { numerals } = usePrefs();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  // The header needs no vault data: render it in the server HTML so it paints before JS loads.
  const header = (
    <PageHeader
      glossary="العائد المرجح بالنقود"
      title="محفظتي والأداء"
      term="Portfolio & XIRR"
      back={{ href: "/portfolio", label: "محفظتي وسجلّي" }}
      intro="ما تملكينه بآخر سعر معروف وتاريخه. السعر الناقص لا يُحسب صفراً، والسعر القديم يظهر للاطلاع فقط."
    />
  );
  if (p.status !== "ready")
    return (
      <div className="flex flex-col gap-6">
        {header}
        <VaultGate loading={p.status === "loading"}>{null}</VaultGate>
      </div>
    );
  const m = p.marked;
  const s = p.state;
  const held = m?.holdings ?? [];
  const needsFx =
    held.some((h) => h.status === "fx_missing") ||
    held.some((h) => SYMBOLS.get(h.symbol)?.currency === "USD");

  async function refresh() {
    if (p.status !== "ready") return;
    setBusy(true);
    const out = await refreshQuotes(
      p.id,
      held.map((h) => h.symbol),
    );
    setBusy(false);
    setMsg(
      out.kind === "done"
        ? `حُدّث ${localizeDigits(String(out.updated), numerals)} سعر${out.failed ? `، وتعذّر ${localizeDigits(String(out.failed), numerals)}` : ""}.`
        : REFRESH_MESSAGE[out.kind],
    );
  }

  const profit =
    s && m?.complete
      ? sub(
          sum([s.realized, sub(m.valuedMarketValue, m.costOfValued), s.dividends]),
          s.standaloneFees,
        )
      : null;

  return (
    <div className="flex flex-col gap-6">
      {header}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={btn.primary}
          onClick={() => void refresh()}
          disabled={busy || held.length === 0}
        >
          {busy ? "جارٍ التحديث…" : "تحديث الأسعار"}
        </button>
        <span className="text-sm text-taupe">
          أسعار للقراءة فقط — لا تنفيذ صفقات ولا ربط بحسابات.
        </span>
      </div>
      {msg && (
        <Notice tone="calm" role="status">
          {msg}
        </Notice>
      )}

      {m?.anyStale && (
        <Notice tone="attention">
          بعض الأسعار أقدم من {localizeDigits(String(STALE_HOURS), numerals)} ساعة. القيم للاطلاع
          فقط، ولا نحسب بها كميات شراء دقيقة.
        </Notice>
      )}
      {m && m.unvalued.length > 0 && (
        <Notice tone="risk">
          لا يوجد سعر صالح لـ: {m.unvalued.map(symbolLabel).join("، ")}. القيمة الإجمالية تشمل
          الحيازات المسعّرة فقط.
        </Notice>
      )}

      {s && m && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="قيمة الحيازات المسعّرة">
            <Money value={m.valuedMarketValue} size="md" />
          </Stat>
          <Stat label="تكلفتها">
            <Money value={m.costOfValued} size="md" />
          </Stat>
          <Stat
            label="ربح/خسارة غير محققة"
            tone={m.valuedMarketValue < m.costOfValued ? "risk" : undefined}
          >
            <Money value={sub(m.valuedMarketValue, m.costOfValued)} size="md" />
          </Stat>
          <Stat label="نقد في حساب الاستثمار">
            <Money value={s.cash} size="md" />
          </Stat>
          <Stat label="إجمالي الربح (محقق + غير محقق + توزيعات − رسوم)">
            {profit === null ? "يحتاج كل الأسعار" : <Money value={profit} size="md" />}
          </Stat>
          <Stat label="العائد السنوي الموزون بالمبالغ (XIRR)">
            {p.xirr === null ? (
              "يحتاج كل الأسعار"
            ) : p.xirr.status === "ok" ? (
              <span className="num text-lg font-bold">
                {formatPercent(new D(p.xirr.rate), numerals, 2)}
                {m.anyStale ? " *" : ""}
              </span>
            ) : (
              <span className="text-sm">{XIRR_REASON[p.xirr.reason]}</span>
            )}
          </Stat>
        </div>
      )}
      {p.xirr?.status === "ok" && m?.anyStale && (
        <p className="text-xs text-taupe">* محسوب بسعر قديم — تقريبي.</p>
      )}

      <Section title="الحيازات">
        {held.length === 0 ? (
          <p className="text-taupe">لا حيازات بعد. سجّلي عملية شراء في «سجل عملياتي».</p>
        ) : (
          <div
            className="relative overflow-x-auto"
            tabIndex={0}
            role="region"
            aria-label="جدول قابل للتمرير أفقيًا"
          >
            <table className="w-full min-w-[46rem] text-sm" data-testid="holdings-table">
              <thead className="text-taupe">
                <tr className="border-b border-hairline">
                  {[
                    "المنتج",
                    "الوحدات",
                    "متوسط التكلفة",
                    "آخر سعر",
                    "القيمة",
                    "غير محقق",
                    "الوزن",
                  ].map((h) => (
                    <th key={h} className="py-2 pe-4 text-start whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {held.map((h) => (
                  <tr key={h.symbol} className="border-b border-hairline/60 align-top">
                    <td className="py-2 pe-4 font-semibold">{symbolLabel(h.symbol)}</td>
                    <td className="num py-2 pe-4">
                      {localizeDigits(h.units.toString(), numerals)}
                    </td>
                    <td className="py-2 pe-4">
                      <Money value={h.avgCost} size="sm" />
                    </td>
                    <td className="py-2 pe-4">
                      <div className="flex flex-col gap-1">
                        {h.markHalalas !== null && <Money value={h.markHalalas} size="sm" />}
                        <Badge tone={PRICE_STATUS[h.status].tone}>
                          {PRICE_STATUS[h.status].text}
                        </Badge>
                        {h.observedAt && (
                          <span className="text-xs text-taupe">
                            {formatDateAr(h.observedAt.slice(0, 10), numerals)}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2 pe-4">
                      {h.value === null ? "—" : <Money value={h.value} size="sm" />}
                    </td>
                    <td className="py-2 pe-4">
                      {h.unrealized === null ? "—" : <Money value={h.unrealized} size="sm" />}
                    </td>
                    <td className="num py-2 pe-4">
                      {h.weight === null ? "—" : formatPercent(h.weight, numerals)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      {held.length > 0 && (
        <Section title="إدخال سعر يدوي">
          <p className="mb-4 text-sm text-taupe">
            انسخي السعر من موقع رسمي (تداول أو مدير الصندوق) واكتبي تاريخه. لا نخمّن الأسعار.
          </p>
          <div className="flex flex-col gap-5">
            {held.map((h) => (
              <ManualPrice
                key={h.symbol}
                id={p.id}
                symbol={h.symbol}
                currency={SYMBOLS.get(h.symbol)?.currency ?? "SAR"}
              />
            ))}
            {needsFx && <ManualPrice id={p.id} symbol={FX_USD_SAR} currency="SAR" />}
          </div>
        </Section>
      )}

      {m?.complete && held.length > 0 && (
        <Section title="ربطها بلوحتي">
          <p className="mb-3 text-sm">
            رقم «فلوسي المستثمرة» في لوحتكِ:{" "}
            {p.doc.profile.investments === null ? (
              "غير مُدخل بعد"
            ) : (
              <Money value={p.doc.profile.investments} size="sm" />
            )}{" "}
            — قيمة الحيازات هنا: <Money value={m.valuedMarketValue} size="sm" />.
          </p>
          <button
            type="button"
            className={btn.secondary}
            onClick={() => {
              void syncInvestments(p.id, m.valuedMarketValue).then(() =>
                setMsg("حُدّث رقم الاستثمارات في لوحتكِ ✓"),
              );
            }}
          >
            اعتماد قيمة الحيازات في لوحتي
          </button>
          {m.anyStale && <p className="mt-2 text-xs text-taupe">تنبيه: بعض الأسعار قديمة.</p>}
        </Section>
      )}
      {s && m && (
        <p className="text-xs text-taupe">
          صافي ثروة حساب الاستثمار: <Money value={add(s.cash, m.valuedMarketValue)} size="sm" />
        </p>
      )}
    </div>
  );
}
