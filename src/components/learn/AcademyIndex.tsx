"use client";

import Link from "next/link";
import { Notice, PageHeader, ProgressRing, Section, VaultGate } from "@/components/ui/kit";
import { D } from "@/lib/finance-engine/decimal";
import { localizeDigits } from "@/lib/format/numbers";
import { ACADEMY_NOTE, CHAPTERS, LESSONS } from "@/lib/learn/content";
import { usePrefs } from "@/lib/prefs/store";
import { useVault } from "@/lib/vault/store";

export function AcademyIndex() {
  const { entry } = useVault();
  const { numerals } = usePrefs();
  // Static header renders on the server, so it paints before the vault opens (LCP).
  const header = (
    <PageHeader
      title="أكاديميتي المالية"
      term="Financial Academy"
      back={{ href: "/learn", label: "تعلّمي واختاري" }}
      intro="٢٦ درساً قصيراً بلغة بسيطة وأمثلة بالريال — من الميزانية إلى حماية مشروعكِ."
    />
  );
  if (entry.status !== "ready")
    return (
      <div className="flex flex-col gap-6">
        {header}
        <VaultGate loading={entry.status === "loading"}>{null}</VaultGate>
      </div>
    );
  const done = entry.doc.learning.lessons;
  const count = LESSONS.filter((l) => done[l.id]).length;
  const next = LESSONS.find((l) => !done[l.id]);
  return (
    <div className="flex flex-col gap-6">
      {header}
      <div className="card flex flex-wrap items-center gap-5 p-5">
        <ProgressRing value={new D(count).div(LESSONS.length)} label="تقدّمي في الأكاديمية" />
        <div>
          <p className="text-lg font-bold">
            {localizeDigits(String(count), numerals)} من{" "}
            {localizeDigits(String(LESSONS.length), numerals)} درساً
          </p>
          {next ? (
            <Link
              href={`/learn/academy/${next.id}`}
              className="font-semibold text-rosewood underline decoration-champagne underline-offset-4"
            >
              تابعي: {next.titleAr} ←
            </Link>
          ) : (
            <p className="text-emerald">أكملتِ كل الدروس ✓</p>
          )}
        </div>
      </div>
      <Notice tone="whisper">{ACADEMY_NOTE}</Notice>
      {CHAPTERS.map((c) => (
        <Section key={c.id} title={c.titleAr}>
          <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {LESSONS.filter((l) => l.chapterId === c.id).map((l) => (
              <li key={l.id}>
                <Link
                  href={`/learn/academy/${l.id}`}
                  className="tap flex items-center justify-between gap-3 rounded-xl border border-hairline bg-silk px-4 py-3 hover:bg-petal"
                >
                  <span>
                    <span className="num text-taupe">
                      {localizeDigits(String(l.order), numerals)}.
                    </span>{" "}
                    <span className="font-semibold">{l.titleAr}</span>
                    <span className="block text-xs text-taupe">
                      {localizeDigits(String(l.estimatedMinutes), numerals)} دقائق
                    </span>
                  </span>
                  {done[l.id] ? (
                    <span className="text-emerald" aria-label="مكتمل">
                      ✓
                    </span>
                  ) : (
                    <span className="text-taupe" aria-hidden>
                      ←
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ol>
        </Section>
      ))}
    </div>
  );
}
