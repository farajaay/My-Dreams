"use client";

import { useState } from "react";
import { ErrorSummary, Field, parseAll, SelectField } from "@/components/ui/form";
import { btn, Notice, PageHeader, Section, Stat, VaultGate } from "@/components/ui/kit";
import { Money } from "@/components/ui/Money";
import { KIT } from "@/lib/finance-engine/fixtures";
import { ZERO } from "@/lib/finance-engine/money";
import { monthKey, walletAsOf } from "@/lib/finance-engine/wallet";
import { formatDateAr, monthLabelAr, todayRiyadh } from "@/lib/format/date";
import { formatPercent } from "@/lib/format/numbers";
import { usePrefs } from "@/lib/prefs/store";
import { updateVault } from "@/lib/vault/store";
import { useOverview } from "@/lib/vault/useOverview";

const CATEGORIES = [
  "مقاهي ومطاعم",
  "عناية وعطور",
  "هدايا لنفسي",
  "ملابس وإكسسوارات",
  "تجارب وترفيه",
  "أخرى",
];
const QUICK = [
  { item: "قهوة", category: "مقاهي ومطاعم" },
  { item: "عطر", category: "عناية وعطور" },
  { item: "مطعم", category: "مقاهي ومطاعم" },
  { item: "هدية لنفسي", category: "هدايا لنفسي" },
];

export function WalletTool() {
  const st = useOverview();
  const { numerals } = usePrefs();
  const [item, setItem] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]!);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayRiyadh());
  const [budget, setBudget] = useState("");
  const [tried, setTried] = useState(false);
  // Static header renders on the server, so it paints before the vault opens (LCP).
  const header = (
    <PageHeader
      title="صندوق دلعي"
      term="Guilt-Free Rollover Wallet"
      back={{ href: "/dreams", label: "أحلامي وقراراتي" }}
    />
  );
  if (st.status !== "ready")
    return (
      <div className="flex flex-col gap-6">
        {header}
        <VaultGate loading>{null}</VaultGate>
      </div>
    );
  const { doc, id, asOf } = st;

  if (doc.profile.monthlyEnjoyment === null || !doc.wallet) {
    const r = parseAll({ budget: "money" } as const, { budget });
    return (
      <div className="flex flex-col gap-6">
        {header}
        <Section title="حدّدي مخصص الدلع الشهري">
          <form
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={(e) => {
              e.preventDefault();
              if (!r.valid || r.data.budget === null) return;
              void updateVault(id, (d) => ({
                ...d,
                profile: { ...d.profile, monthlyEnjoyment: r.data.budget },
                wallet: {
                  startMonth: asOf.slice(0, 7),
                  openingRollover: ZERO,
                  purchases: d.wallet?.purchases ?? [],
                },
              }));
            }}
          >
            <Field
              label="المبلغ الشهري"
              value={budget}
              onChange={setBudget}
              error={r.errors.budget}
              className="sm:w-72"
            />
            <button
              type="submit"
              className={btn.primary}
              disabled={!r.valid || r.data.budget === null}
            >
              فتح صندوق دلعي
            </button>
          </form>
        </Section>
      </div>
    );
  }

  const w = walletAsOf({ ...doc.wallet, monthlyAllocation: doc.profile.monthlyEnjoyment }, asOf);
  const thisMonth = doc.wallet.purchases
    .filter((p) => monthKey(p.date) === monthKey(asOf))
    .sort((a, b) => b.date.localeCompare(a.date));
  const parsed = parseAll({ item: "text", amount: "money", date: "date" } as const, {
    item,
    amount,
    date,
  });
  const errors: Record<string, string | undefined> = { ...parsed.errors };
  if (!parsed.data.item) errors.item = "ماذا اشتريتِ؟";
  if (!parsed.data.amount || parsed.data.amount <= 0n) errors.amount = "المبلغ مطلوب";
  if (parsed.data.date && parsed.data.date < `${doc.wallet.startMonth}-01`)
    errors.date = "قبل بداية الصندوق";
  if (parsed.data.date && parsed.data.date > asOf) errors.date = "لا يمكن تسجيل مشتريات مستقبلية";
  const valid = Object.values(errors).every((e) => !e);

  return (
    <div className="flex flex-col gap-6">
      {header}
      <Notice tone="whisper">{KIT.demoVault.dalaiWallet.reassuranceMessageAr}</Notice>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="المتاح لاستمتاعكِ اليوم" tone="verified">
          <Money value={w.current.availableNow} size="lg" />
        </Stat>
        <Stat label="صرفتِ هذا الشهر">
          <Money value={w.current.spent} size="lg" />
        </Stat>
        <Stat label="بعد ٣ أشهر دون صرف">
          <Money value={w.current.after3MonthsNoSpend} size="lg" />
        </Stat>
        <Stat label="بعد ٦ أشهر دون صرف">
          <Money value={w.current.after6MonthsNoSpend} size="lg" />
        </Stat>
      </div>
      {!w.current.withinBudget && (
        <Notice tone="attention">
          تجاوزتِ رصيد هذا الشهر بـ <Money value={w.current.overspend} size="sm" />. لا بأس — لا نأخذ
          شيئاً من احتياطيكِ أو أحلامكِ، والشهر القادم يبدأ بمخصص جديد.
        </Notice>
      )}

      <Section title="سجّلي متعتكِ بسرعة">
        <div className="mb-3 flex flex-wrap gap-2">
          {QUICK.map((q) => (
            <button
              key={q.item}
              type="button"
              className={btn.secondary}
              onClick={() => {
                setItem(q.item);
                setCategory(q.category);
              }}
            >
              {q.item}
            </button>
          ))}
        </div>
        <form
          className="flex flex-col gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setTried(true);
            if (!valid) return;
            await updateVault(id, (d) => ({
              ...d,
              wallet: d.wallet && {
                ...d.wallet,
                purchases: [
                  ...d.wallet.purchases,
                  {
                    id: `dl-${crypto.randomUUID()}`,
                    date: parsed.data.date!,
                    item: parsed.data.item!,
                    category,
                    amount: parsed.data.amount!,
                  },
                ],
              },
            }));
            setItem("");
            setAmount("");
            setTried(false);
          }}
        >
          {tried && (
            <ErrorSummary
              errors={errors}
              labels={{ item: "الشيء", amount: "المبلغ", date: "التاريخ" }}
            />
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <Field
              kind="text"
              label="الشيء"
              value={item}
              onChange={setItem}
              error={tried ? errors.item : undefined}
            />
            <SelectField
              label="النوع"
              value={category}
              onChange={setCategory}
              options={CATEGORIES.map((c) => ({ value: c, label: c }))}
            />
            <Field
              label="المبلغ"
              value={amount}
              onChange={setAmount}
              error={tried ? errors.amount : undefined}
            />
            <Field
              kind="date"
              label="التاريخ"
              value={date}
              onChange={setDate}
              error={tried ? errors.date : undefined}
            />
          </div>
          <button type="submit" className={`${btn.primary} w-fit`}>
            تسجيل بلا ذنب ✓
          </button>
        </form>
      </Section>

      <Section title={`مشتريات ${monthLabelAr(monthKey(asOf), numerals)}`}>
        {thisMonth.length === 0 ? (
          <p className="text-taupe">لا مشتريات مسجلة هذا الشهر.</p>
        ) : (
          <ul className="divide-y divide-hairline">
            {thisMonth.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span>
                  <span className="font-semibold">{p.item}</span>{" "}
                  <span className="text-xs text-taupe">
                    • {p.category} • {formatDateAr(p.date, numerals)}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  <Money value={p.amount} size="sm" />
                  <button
                    type="button"
                    className={btn.ghost}
                    aria-label={`حذف ${p.item}`}
                    onClick={() =>
                      void updateVault(id, (d) => ({
                        ...d,
                        wallet: d.wallet && {
                          ...d.wallet,
                          purchases: d.wallet.purchases.filter((x) => x.id !== p.id),
                        },
                      }))
                    }
                  >
                    حذف
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="الترحيل الشهري التلقائي">
        <div
          className="relative overflow-x-auto"
          tabIndex={0}
          role="region"
          aria-label="جدول قابل للتمرير أفقيًا"
        >
          <table className="num w-full min-w-[32rem] text-sm">
            <thead className="text-taupe">
              <tr>
                {["الشهر", "رصيد البداية", "المخصص", "المصروف", "المرحّل", "نسبة الصرف"].map((h) => (
                  <th key={h} className="py-2 text-start font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {w.history.map((r, i) => (
                <tr key={w.months[i]} className="border-t border-hairline">
                  <td className="py-2">{monthLabelAr(w.months[i]!, numerals)}</td>
                  <td>
                    <Money value={r.opening} size="sm" />
                  </td>
                  <td>
                    <Money value={r.allocation} size="sm" />
                  </td>
                  <td>
                    <Money value={r.spent} size="sm" />
                  </td>
                  <td>
                    <Money value={r.closing} size="sm" />
                  </td>
                  <td className={r.balanced ? "text-emerald" : "text-terracotta"}>
                    {formatPercent(r.spendRatio, numerals, 0)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
