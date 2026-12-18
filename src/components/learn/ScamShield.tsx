"use client";

import { useState } from "react";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { btn, Notice, PageHeader, Section } from "@/components/ui/kit";
import { localizeDigits } from "@/lib/format/numbers";
import { GUIDES } from "@/lib/learn/content";
import { usePrefs } from "@/lib/prefs/store";

const S = GUIDES.scamShield;

export function ScamShield() {
  const { numerals } = usePrefs();
  const [flags, setFlags] = useState<Set<number>>(new Set());
  const [checks, setChecks] = useState<Set<number>>(new Set());
  const [checked, setChecked] = useState(false);
  const hits = S.redFlags.filter((f) => flags.has(f.id));
  const allChecks = checks.size === S.preTransferChecklistAr.length;
  const toggle = (set: Set<number>, v: number) => {
    const n = new Set(set);
    if (n.has(v)) n.delete(v);
    else n.add(v);
    return n;
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="درع الاحتيال"
        term="Scam Shield"
        back={{ href: "/learn", label: "تعلّمي واختاري" }}
        intro="قبل أي تحويل أو اشتراك: افحصي العرض بهدوء. الاستعجال نفسه علامة خطر."
      />
      <Notice tone="risk" title="لن نطلبها أبداً — ولا أي جهة أمينة">
        كلمة المرور، رمز التحقق (OTP)، موافقة نفاذ لعملية لم تبدئيها، أو بيانات بطاقتكِ. من يطلبها
        منكِ عبر اتصال أو رسالة: أنهي المحادثة.
      </Notice>

      <Section title="هل هذا احتيال؟ — فحص سريع">
        <p className="mb-3 text-sm text-taupe">
          اختاري كل ما ينطبق على العرض أو الرسالة التي وصلتكِ:
        </p>
        <fieldset>
          <legend className="sr-only">علامات الخطر</legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {S.redFlags.map((f) => (
              <label
                key={f.id}
                className={`tap flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 ${flags.has(f.id) ? "border-crimson/40 bg-garnet" : "border-hairline bg-input"}`}
              >
                <input
                  type="checkbox"
                  checked={flags.has(f.id)}
                  onChange={() => {
                    setFlags((s) => toggle(s, f.id));
                    setChecked(false);
                  }}
                  className="accent-plum"
                />
                {f.titleAr}
              </label>
            ))}
          </div>
        </fieldset>
        <button type="button" className={`${btn.primary} mt-4`} onClick={() => setChecked(true)}>
          افحصي العرض
        </button>
        {checked && (
          <div className="mt-4" aria-live="polite">
            {hits.length > 0 ? (
              <Notice
                tone="risk"
                role="alert"
                title={`${localizeDigits(String(hits.length), numerals)} علامة خطر — أوقفي التحويل الآن`}
              >
                <ul className="mt-1 flex flex-col gap-1">
                  {hits.map((h) => (
                    <li key={h.id}>
                      <strong>{h.titleAr}:</strong> {h.protectionActionAr}
                    </li>
                  ))}
                </ul>
              </Notice>
            ) : (
              <Notice tone="calm" role="status" title="لم تختاري علامة خطر">
                هذا لا يعني أن العرض آمن. أكملي قائمة «قبل التحويل» أدناه، وتحققي من الترخيص بنفسكِ.
              </Notice>
            )}
          </div>
        )}
      </Section>

      <Section title="قبل أي تحويل">
        <ul className="flex flex-col gap-2">
          {S.preTransferChecklistAr.map((c, i) => (
            <li key={c}>
              <label className="tap flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={checks.has(i)}
                  onChange={() => setChecks((s) => toggle(s, i))}
                  className="accent-plum"
                />
                {c}
              </label>
            </li>
          ))}
        </ul>
        <p
          role="status"
          className={`mt-3 text-sm font-semibold ${allChecks ? "text-emerald" : "text-taupe"}`}
        >
          {allChecks
            ? "أكملتِ الفحص ✓ — ومع ذلك، إن ساوركِ شك فالتأجيل أرخص من الخسارة."
            : `${localizeDigits(String(checks.size), numerals)} من ${localizeDigits(String(S.preTransferChecklistAr.length), numerals)}`}
        </p>
      </Section>

      <Section title="كل علامات الخطر وكيف تحمين نفسكِ">
        <ol className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {S.redFlags.map((f) => (
            <li key={f.id} className="rounded-xl bg-calc p-3 text-sm">
              <p className="font-bold">{f.titleAr}</p>
              <p>{f.protectionActionAr}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Notice tone="attention" title="إذا حوّلتِ بالخطأ">
        {S.emergencyNoteAr}
      </Notice>

      <Section title="قنوات البلاغ الرسمية">
        <ul className="flex flex-col gap-2 text-sm">
          {S.officialReportingChannels.map((c) => (
            <li key={c.url}>
              <ExternalLink href={c.url}>{c.descriptionAr}</ExternalLink>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
