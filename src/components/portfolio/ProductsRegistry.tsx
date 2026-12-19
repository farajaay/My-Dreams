"use client";

import { useState } from "react";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { SelectField } from "@/components/ui/form";
import { Badge, btn, Notice, PageHeader, VaultGate } from "@/components/ui/kit";
import { formatDateAr, todayRiyadh } from "@/lib/format/date";
import { localizeDigits } from "@/lib/format/numbers";
import {
  CATEGORY_AR,
  PRODUCTS,
  REGISTRY_VERIFIED_AT,
  reviewDue,
  type Product,
} from "@/lib/market/products";
import { usePrefs } from "@/lib/prefs/store";
import type { LinkCheck } from "@/lib/vault/model";
import { saveLinkCheck } from "@/lib/vault/portfolio";
import { useVault } from "@/lib/vault/store";

const HORIZON_AR: Record<string, string> = {
  under_1y: "أقل من سنة",
  "1_2y": "١–٢ سنة",
  "3_5y": "٣–٥ سنوات",
  "5y_plus": "أكثر من ٥ سنوات",
};
const CHECK_AR: Record<
  LinkCheck["result"],
  { tone: "verified" | "risk" | "attention"; text: string }
> = {
  ok: { tone: "verified", text: "الرابط يعمل" },
  broken: { tone: "risk", text: "الرابط لا يعمل" },
  changed: { tone: "attention", text: "المعلومات تغيّرت" },
};

/** A bare number with no period or unit cannot be read safely — shown as missing. */
const unclearPerformance = (s: string) => /^[\d.]+$/.test(s.trim());

function Card({
  p,
  check,
  onCheck,
}: {
  p: Product;
  check?: LinkCheck;
  onCheck: (r: LinkCheck["result"]) => void;
}) {
  const { numerals } = usePrefs();
  const today = todayRiyadh();
  const last = check && check.checkedAt > p.lastVerifiedAt ? check.checkedAt : p.lastVerifiedAt;
  const due = reviewDue(last, today);
  const perfMissing =
    p.datedPerformanceAr === "غير مثبت" || unclearPerformance(p.datedPerformanceAr);
  return (
    <li className="card flex flex-col gap-3 p-5" data-testid="product-card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-ink">{p.nameAr}</h2>
          <p className="text-sm text-taupe">
            {p.providerAr} • {p.typeLabelAr}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={p.riskLevel >= 4 ? "risk" : p.riskLevel >= 3 ? "attention" : "calm"}>
            مخاطرة {localizeDigits(String(p.riskLevel), numerals)} من ٥ • {p.riskLabelAr}
          </Badge>
          {p.allowsRigidDeadline && <Badge tone="verified">يناسب موعداً ثابتاً</Badge>}
        </div>
      </div>
      <dl className="grid grid-cols-1 gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-taupe">المدة المناسبة</dt>
          <dd>{p.suitableHorizons.map((h) => HORIZON_AR[h] ?? h).join("، ")}</dd>
        </div>
        <div>
          <dt className="text-taupe">الحد الأدنى</dt>
          <dd>{p.minInvestmentAr}</dd>
        </div>
        <div>
          <dt className="text-taupe">آلية العمل</dt>
          <dd>{p.mechanicsAr}</dd>
        </div>
        <div>
          <dt className="text-taupe">المخاطر والرسوم</dt>
          <dd>{p.risksAndFeesAr}</dd>
        </div>
        <div>
          <dt className="text-taupe">الضوابط الشرعية</dt>
          <dd>{p.shariaStatusAr}</dd>
        </div>
        <div>
          <dt className="text-taupe">أداء مؤرّخ</dt>
          <dd>
            {perfMissing ? (
              <Badge tone="attention">غير مثبت — راجعي صفحة المنتج</Badge>
            ) : (
              <>
                {p.datedPerformanceAr}{" "}
                <span className="text-xs text-taupe">(الأداء السابق لا يضمن المستقبل)</span>
              </>
            )}
          </dd>
        </div>
      </dl>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <ExternalLink href={p.officialUrl}>الصفحة الرسمية</ExternalLink>
        <span className="text-xs text-taupe">
          {p.verificationBadgeAr} • {formatDateAr(p.lastVerifiedAt, numerals)}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-hairline pt-3">
        <span className="text-sm font-semibold">فحص الرابط:</span>
        {check ? (
          <Badge tone={CHECK_AR[check.result].tone}>
            {CHECK_AR[check.result].text} • {formatDateAr(check.checkedAt, numerals)}
          </Badge>
        ) : (
          <span className="text-xs text-taupe">لم تفحصيه بعد</span>
        )}
        {due && <Badge tone="attention">المراجعة مستحقة</Badge>}
        <div className="flex flex-wrap gap-1">
          {(Object.keys(CHECK_AR) as LinkCheck["result"][]).map((k) => (
            <button
              key={k}
              type="button"
              className={btn.ghost}
              onClick={() => onCheck(k)}
              aria-label={`${CHECK_AR[k].text} — ${p.nameAr}`}
            >
              {CHECK_AR[k].text}
            </button>
          ))}
        </div>
      </div>
    </li>
  );
}

export function ProductsRegistry() {
  const { id, entry } = useVault();
  const { numerals } = usePrefs();
  const [cat, setCat] = useState("all");
  const [risk, setRisk] = useState("5");
  // Static header renders on the server, so it paints before the vault opens (LCP).
  const header = (
    <PageHeader
      title="دليل الأدوات الموثّقة"
      term="Product Registry"
      back={{ href: "/portfolio", label: "محفظتي وسجلّي" }}
      intro={`${localizeDigits(String(PRODUCTS.length), numerals)} أداة سعودية وعالمية متوافقة، بروابط رسمية فقط. آخر توثيق شامل: ${formatDateAr(REGISTRY_VERIFIED_AT, numerals)}.`}
    />
  );
  if (entry.status !== "ready")
    return (
      <div className="flex flex-col gap-6">
        {header}
        <VaultGate loading={entry.status === "loading"}>{null}</VaultGate>
      </div>
    );
  const cats = [...new Set(PRODUCTS.map((p) => p.category))];
  const shown = PRODUCTS.filter(
    (p) => (cat === "all" || p.category === cat) && p.riskLevel <= Number(risk),
  );
  const checks = entry.doc.linkChecks;
  const broken = PRODUCTS.filter(
    (p) => checks[p.id]?.result !== undefined && checks[p.id]!.result !== "ok",
  );

  return (
    <div className="flex flex-col gap-6">
      {header}
      <Notice tone="whisper">
        للمقارنة والفهم فقط، وليست توصية شراء. قبل أي قرار افتحي الصفحة الرسمية واقرئي أحدث نشرة
        شروط وأحكام. إذا وجدتِ رابطاً لا يعمل أو معلومة تغيّرت، سجّليها هنا — لا نصحّح بيانات المنتج
        تلقائياً.
      </Notice>
      {broken.length > 0 && (
        <Notice tone="attention" role="status">
          تحتاج مراجعة: {broken.map((p) => p.nameAr).join("، ")}.
        </Notice>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SelectField
          label="الفئة"
          value={cat}
          onChange={setCat}
          options={[
            { value: "all", label: "كل الفئات" },
            ...cats.map((c) => ({ value: c, label: CATEGORY_AR[c] ?? c })),
          ]}
        />
        <SelectField
          label="أعلى مخاطرة أقبلها"
          value={risk}
          onChange={setRisk}
          options={["1", "2", "3", "4", "5"].map((r) => ({
            value: r,
            label: `${localizeDigits(r, numerals)} من ٥`,
          }))}
        />
      </div>
      <p className="text-sm text-taupe" role="status">
        {localizeDigits(String(shown.length), numerals)} أداة مطابقة
      </p>
      <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {shown.map((p) => (
          <Card
            key={p.id}
            p={p}
            check={checks[p.id]}
            onCheck={(r) => void saveLinkCheck(id, p.id, r, todayRiyadh())}
          />
        ))}
      </ul>
    </div>
  );
}
