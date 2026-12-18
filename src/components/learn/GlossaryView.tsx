"use client";

import Link from "next/link";
import { useId, useMemo, useState, useSyncExternalStore } from "react";
import { PageHeader } from "@/components/ui/kit";
import { localizeDigits } from "@/lib/format/numbers";
import { TERMS } from "@/lib/learn/content";
import { matches } from "@/lib/learn/normalize";
import { appRoute } from "@/lib/learn/routes";
import { usePrefs } from "@/lib/prefs/store";

export function GlossaryView() {
  const { numerals } = usePrefs();
  const id = useId();
  const fromUrl = useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).get("q") ?? "",
    () => "",
  );
  const [typed, setQ] = useState<string | null>(null);
  const q = typed ?? fromUrl;
  const shown = useMemo(
    () =>
      TERMS.filter((t) =>
        matches(`${t.termAr} ${t.termEn} ${t.simpleExplanationAr} ${t.searchNormalized}`, q),
      ),
    [q],
  );
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="قاموسي المالي"
        term="Glossary"
        back={{ href: "/learn", label: "تعلّمي واختاري" }}
        intro={`${localizeDigits(String(TERMS.length), numerals)} مصطلحاً بلغة بسيطة: ماذا يعني، مثال بالريال، وخطوة عملية.`}
      />
      <div className="card p-4">
        <label htmlFor={id} className="text-sm font-semibold">
          ابحثي بالعربية أو الإنجليزية
        </label>
        <input
          id={id}
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            const u = new URL(window.location.href);
            if (e.target.value) u.searchParams.set("q", e.target.value);
            else u.searchParams.delete("q");
            window.history.replaceState(null, "", u);
          }}
          placeholder="مثال: صكوك، XIRR، التضخم"
          className="tap mt-1 w-full rounded-xl border border-hairline bg-input px-4"
        />
        <p role="status" className="mt-2 text-sm text-taupe">
          {localizeDigits(String(shown.length), numerals)} نتيجة
        </p>
      </div>
      {shown.length === 0 ? (
        <p className="text-taupe">لا نتائج. جرّبي كلمة أقصر أو مرادفاً.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2" data-testid="glossary-list">
          {shown.map((t) => (
            <li key={t.id} id={t.id} className="card flex flex-col gap-2 p-4">
              <h2 className="text-lg font-bold">
                {t.termAr} <bdi className="term font-normal">{t.termEn}</bdi>
              </h2>
              <p>{t.simpleExplanationAr}</p>
              <dl className="grid grid-cols-1 gap-1 text-sm">
                <div>
                  <dt className="inline font-semibold">مثال: </dt>
                  <dd className="inline num">{localizeDigits(t.exampleSarAr, numerals)}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">خطوة: </dt>
                  <dd className="inline">{t.actionStepAr}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold text-terracotta">انتبهي: </dt>
                  <dd className="inline">{t.watchOutAr}</dd>
                </div>
              </dl>
              <Link
                href={appRoute(t.appRoute)}
                className="mt-auto text-sm font-semibold text-rosewood underline decoration-champagne underline-offset-4"
              >
                أين أراه في التطبيق؟ ←
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
