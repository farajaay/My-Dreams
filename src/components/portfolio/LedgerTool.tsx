"use client";

import { useState } from "react";
import { ErrorSummary, Field, parseAll, SelectField } from "@/components/ui/form";
import { Badge, btn, Notice, PageHeader, Section, Stat, VaultGate } from "@/components/ui/kit";
import { Money } from "@/components/ui/Money";
import { LedgerError } from "@/lib/finance-engine/ledger";
import { mulInt, ZERO, type Halalas } from "@/lib/finance-engine/money";
import { formatDateAr, todayRiyadh } from "@/lib/format/date";
import { localizeDigits } from "@/lib/format/numbers";
import { ledgerSymbol, PRODUCTS, symbolLabel } from "@/lib/market/products";
import { usePrefs } from "@/lib/prefs/store";
import type { StoredEvent } from "@/lib/vault/model";
import { postEvent, reverseEvent } from "@/lib/vault/portfolio";
import { usePortfolio } from "@/lib/vault/usePortfolio";

type Kind = Exclude<StoredEvent["kind"], "reversal">;
export const KIND_AR: Record<StoredEvent["kind"], string> = {
  deposit: "إيداع",
  withdrawal: "سحب",
  buy: "شراء",
  sell: "بيع",
  dividend: "توزيع أرباح",
  fee: "رسوم",
  internal_transfer: "تحويل داخلي",
  reversal: "قيد عكسي",
};
export const LEDGER_ERROR_AR: Record<LedgerError["code"], string> = {
  oversell: "لا يمكن بيع وحدات أكثر مما تملكين في ذلك التاريخ.",
  negative_cash:
    "هذه العملية تجعل نقد حساب الاستثمار سالباً في ذلك التاريخ — سجّلي الإيداع أولاً أو راجعي المبلغ.",
  unknown_position: "لا توجد حيازة في هذا المنتج في ذلك التاريخ.",
  unknown_reversal: "هذه العملية صُحّحت من قبل.",
  idempotency_conflict: "سُجّلت عملية بالمفتاح نفسه من قبل.",
  invalid: "بيانات غير صالحة — راجعي الأرقام.",
};

const SPEC = {
  date: "date",
  amount: "money",
  units: "decimal",
  unitPrice: "money",
  fee: "money",
  from: "text",
  to: "text",
  note: "text",
} as const;
type K = keyof typeof SPEC;
const LABELS: Record<K, string> = {
  date: "التاريخ",
  amount: "المبلغ",
  units: "عدد الوحدات",
  unitPrice: "سعر الوحدة",
  fee: "الرسوم",
  from: "من حساب",
  to: "إلى حساب",
  note: "ملاحظة (اختياري)",
};
const NEEDS: Record<Kind, K[]> = {
  deposit: ["date", "amount"],
  withdrawal: ["date", "amount"],
  fee: ["date", "amount"],
  dividend: ["date", "amount"],
  internal_transfer: ["date", "amount", "from", "to"],
  buy: ["date", "units", "unitPrice"],
  sell: ["date", "units", "unitPrice"],
};
const SHOWS: Record<Kind, K[]> = {
  ...NEEDS,
  buy: ["date", "units", "unitPrice", "fee"],
  sell: ["date", "units", "unitPrice", "fee"],
};

const blank = (): Record<K, string> => ({
  date: todayRiyadh(),
  amount: "",
  units: "",
  unitPrice: "",
  fee: "",
  from: "",
  to: "",
  note: "",
});
const newKey = () => crypto.randomUUID();

export function LedgerTool() {
  const p = usePortfolio();
  const { numerals } = usePrefs();
  const [kind, setKind] = useState<Kind>("deposit");
  const [symbol, setSymbol] = useState(ledgerSymbol(PRODUCTS[0]!));
  const [v, setV] = useState(blank);
  const [key, setKey] = useState(newKey);
  const [tried, setTried] = useState(false);
  const [fail, setFail] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  // Static header renders on the server, so it paints before the vault opens (LCP).
  const header = (
    <PageHeader
      title="سجل عملياتي"
      term="Transaction Ledger"
      back={{ href: "/portfolio", label: "محفظتي وسجلّي" }}
      intro="كل عملية تُسجَّل مرة واحدة ولا تُحذف. الخطأ يُصحَّح بقيد عكسي، والتحويل بين حساباتكِ لا يُحسب ربحاً ولا دخلاً."
    />
  );
  if (p.status !== "ready")
    return (
      <div className="flex flex-col gap-6">
        {header}
        <VaultGate loading={p.status === "loading"}>{null}</VaultGate>
      </div>
    );

  const r = parseAll(SPEC, v);
  const errors: Partial<Record<K, string>> = {};
  for (const k of SHOWS[kind]) if (r.errors[k]) errors[k] = r.errors[k];
  for (const k of NEEDS[kind]) {
    const val = r.data[k];
    if (val === null || val === "" || (typeof val === "bigint" && val <= 0n)) errors[k] ??= "مطلوب";
  }
  if ((kind === "buy" || kind === "sell") && r.data.units !== null && Number(r.data.units) <= 0)
    errors.units = "يجب أن يكون أكبر من صفر";
  const valid = Object.keys(errors).length === 0;
  const showsSymbol = kind === "buy" || kind === "sell" || kind === "dividend";

  async function submit() {
    setTried(true);
    setFail(null);
    setDone(null);
    if (!valid || p.status !== "ready") return;
    const d = r.data;
    const date = d.date!;
    const amount = (d.amount ?? ZERO) as Halalas;
    const draft =
      kind === "buy" || kind === "sell"
        ? { kind, date, symbol, units: d.units!, unitPrice: d.unitPrice!, fee: d.fee ?? ZERO }
        : kind === "dividend"
          ? { kind, date, symbol, amount }
          : kind === "internal_transfer"
            ? { kind, date, amount, from: d.from!, to: d.to! }
            : { kind, date, amount };
    try {
      await postEvent(p.id, draft, key, d.note || undefined);
      setDone(`سُجّلت العملية: ${KIND_AR[kind]}.`);
      setV(blank());
      setKey(newKey());
      setTried(false);
    } catch (e) {
      setFail(e instanceof LedgerError ? LEDGER_ERROR_AR[e.code] : "تعذّر الحفظ — حاولي مرة أخرى.");
    }
  }

  async function reverse(e: StoredEvent) {
    if (p.status !== "ready") return;
    if (
      !window.confirm(
        `تصحيح «${KIND_AR[e.kind]}» بتاريخ ${formatDateAr(e.date, numerals)} بقيد عكسي؟ السجل الأصلي يبقى ظاهراً.`,
      )
    )
      return;
    setFail(null);
    try {
      await reverseEvent(p.id, e.id, todayRiyadh(), newKey());
      setDone("أُضيف قيد عكسي — العملية الأصلية باقية في السجل ومشطوبة.");
    } catch (err) {
      setFail(err instanceof LedgerError ? LEDGER_ERROR_AR[err.code] : "تعذّر التصحيح.");
    }
  }

  const s = p.state;
  const newestFirst = [...p.events].reverse();

  return (
    <div className="flex flex-col gap-6">
      {header}

      {p.error && (
        <Notice tone="risk">
          السجل المحفوظ غير متّسق ({p.error}). راجعي آخر عملية وصحّحيها بقيد عكسي.
        </Notice>
      )}

      {s && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Stat label="نقد في حساب الاستثمار">
            <Money value={s.cash} size="md" />
          </Stat>
          <Stat label="صافي ما أودعتِه">
            <Money value={s.netExternalFlows} size="md" />
          </Stat>
          <Stat label="أرباح محققة من البيع">
            <Money value={s.realized} size="md" />
          </Stat>
          <Stat label="توزيعات مستلمة">
            <Money value={s.dividends} size="md" />
          </Stat>
          <Stat label="رسوم مستقلة">
            <Money value={s.standaloneFees} size="md" />
          </Stat>
        </div>
      )}

      <Section title="سجّلي عملية">
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          {tried && <ErrorSummary errors={errors} labels={LABELS} />}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SelectField
              label="نوع العملية"
              value={kind}
              onChange={(k) => {
                setKind(k);
                setTried(false);
              }}
              options={(Object.keys(NEEDS) as Kind[]).map((k) => ({ value: k, label: KIND_AR[k] }))}
            />
            {showsSymbol && (
              <SelectField
                label="المنتج"
                value={symbol}
                onChange={setSymbol}
                options={PRODUCTS.map((x) => ({ value: ledgerSymbol(x), label: x.nameAr }))}
              />
            )}
            {SHOWS[kind].map((k) => (
              <Field
                key={k}
                kind={SPEC[k]}
                label={LABELS[k]}
                value={v[k]}
                required={NEEDS[kind].includes(k)}
                onChange={(x) => setV((s0) => ({ ...s0, [k]: x }))}
                error={tried ? errors[k] : undefined}
              />
            ))}
            <Field
              kind="text"
              label={LABELS.note}
              value={v.note}
              onChange={(x) => setV((s0) => ({ ...s0, note: x }))}
            />
          </div>
          {kind === "internal_transfer" && (
            <p className="text-sm text-taupe">
              تحويل بين حساباتكِ: يُسجَّل للتتبّع فقط ولا يغيّر ثروتكِ أو أرباحكِ.
            </p>
          )}
          {(kind === "buy" || kind === "sell") &&
            r.data.units &&
            r.data.unitPrice &&
            Number.isInteger(Number(r.data.units)) && (
              <p className="text-sm text-taupe">
                القيمة قبل الرسوم:{" "}
                <Money value={mulInt(r.data.unitPrice, BigInt(r.data.units))} size="sm" />
              </p>
            )}
          <button type="submit" className={`${btn.primary} w-fit`}>
            تسجيل العملية
          </button>
          {fail && (
            <Notice tone="risk" role="alert">
              {fail}
            </Notice>
          )}
          {done && (
            <Notice tone="verified" role="status">
              {done}
            </Notice>
          )}
        </form>
      </Section>

      <Section title="السجل الكامل">
        {newestFirst.length === 0 ? (
          <p className="text-taupe">لا عمليات بعد. ابدئي بإيداع في حساب الاستثمار.</p>
        ) : (
          <ul className="divide-y divide-hairline" data-testid="ledger-list">
            {newestFirst.map((e) => {
              const isReversed = p.reversed.has(e.id);
              return (
                <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className={isReversed ? "text-taupe line-through" : ""}>
                    <p className="font-semibold">
                      {KIND_AR[e.kind]}
                      {"symbol" in e && (
                        <span className="font-normal"> • {symbolLabel(e.symbol)}</span>
                      )}
                      {e.kind === "internal_transfer" && (
                        <span className="font-normal">
                          {" "}
                          • {e.from} ← {e.to}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-taupe">
                      {formatDateAr(e.date, numerals)}
                      {(e.kind === "buy" || e.kind === "sell") && (
                        <>
                          {" "}
                          • {localizeDigits(e.units, numerals)} وحدة ×{" "}
                          <Money value={e.unitPrice} size="sm" />
                          {e.fee > 0n && (
                            <>
                              {" "}
                              + رسوم <Money value={e.fee} size="sm" />
                            </>
                          )}
                        </>
                      )}
                      {e.kind === "reversal" && (
                        <> • يلغي «{describe(p.events.find((x) => x.id === e.reverses))}»</>
                      )}
                      {e.note && <> • {e.note}</>}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {"amount" in e && <Money value={e.amount} size="sm" />}
                    {isReversed && <Badge tone="attention">مُلغاة بقيد عكسي</Badge>}
                    {!isReversed && e.kind !== "reversal" && (
                      <button
                        type="button"
                        className={btn.ghost}
                        onClick={() => void reverse(e)}
                        aria-label={`تصحيح ${KIND_AR[e.kind]} ${e.date}`}
                      >
                        تصحيح بقيد عكسي
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Section>
    </div>
  );
}

function describe(e: StoredEvent | undefined) {
  return e ? `${KIND_AR[e.kind]} ${e.date}` : "عملية غير معروفة";
}
