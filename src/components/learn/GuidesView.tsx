"use client";

import { ExternalLink } from "@/components/ui/ExternalLink";
import { Notice, PageHeader, Section } from "@/components/ui/kit";
import { localizeDigits } from "@/lib/format/numbers";
import { GUIDES } from "@/lib/learn/content";
import { usePrefs } from "@/lib/prefs/store";

function Steps({ steps }: { steps: { step: number; titleAr: string; detailAr: string }[] }) {
  const { numerals } = usePrefs();
  return (
    <ol className="flex flex-col gap-3">
      {steps.map((s) => (
        <li key={s.step} className="flex gap-3">
          <span className="num grid size-8 shrink-0 place-items-center rounded-full bg-petal font-bold text-plum">
            {localizeDigits(String(s.step), numerals)}
          </span>
          <div>
            <p className="font-bold">{s.titleAr}</p>
            <p className="text-sm">{s.detailAr}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function GuidesView() {
  const b = GUIDES.bankOnboarding;
  const ip = GUIDES.investmentPlatforms;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="أدلتي خطوة بخطوة"
        term="Step-by-step Guides"
        back={{ href: "/learn", label: "تعلّمي واختاري" }}
        intro="كيف تفتحين حساباً، وتختارين منصة مرخّصة، وتنفّذين أول عملية بنفسكِ — من القنوات الرسمية فقط."
      />
      <Notice tone="attention" title="قاعدة ذهبية">
        هذا التطبيق لا يطلب منكِ أبداً كلمة مرور بنكية أو رمز تحقق أو موافقة نفاذ، ولا ينفّذ أي عملية.
        كل الخطوات تتم في تطبيق الجهة الرسمي باسمكِ.
      </Notice>
      <nav aria-label="أقسام الأدلة" className="flex flex-wrap gap-2 text-sm">
        <a href="#banking" className="rounded-full bg-silk px-4 py-2 font-semibold text-plum">
          فتح حساب بنكي
        </a>
        <a href="#platforms" className="rounded-full bg-silk px-4 py-2 font-semibold text-plum">
          المنصات المرخّصة
        </a>
        <a href="#execution" className="rounded-full bg-silk px-4 py-2 font-semibold text-plum">
          تنفيذ أول عملية
        </a>
      </nav>

      <Section id="banking" title="فتح حساب بنكي">
        <Steps steps={b.steps} />
        <h3 className="mt-6 mb-2 font-bold">صفحات البنوك الرسمية</h3>
        <ul className="flex flex-col gap-2 text-sm">
          {b.banks.map((x) => (
            <li key={x.url}>
              <ExternalLink href={x.url}>{x.nameAr}</ExternalLink>{" "}
              <span className="text-taupe">— {x.noteAr}</span>
            </li>
          ))}
          <li>
            <ExternalLink href={b.nafathUrl}>النفاذ الوطني الموحّد — التواصل</ExternalLink>
          </li>
          <li>
            <ExternalLink href={b.samaComplaintsUrl}>
              البنك المركزي السعودي — تقديم شكوى
            </ExternalLink>
          </li>
        </ul>
      </Section>

      <Section id="platforms" title="المنصات الاستثمارية المرخّصة">
        <Steps steps={ip.steps} />
        <div
          className="relative mt-6 overflow-x-auto"
          tabIndex={0}
          role="region"
          aria-label="جدول قابل للتمرير أفقيًا"
        >
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="text-taupe">
              <tr className="border-b border-hairline">
                {["الجهة", "رقم الترخيص المنشور", "الخدمة", "الرسوم والوصول"].map((h) => (
                  <th key={h} className="py-2 pe-4 text-start whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ip.platforms.map((p) => (
                <tr key={p.nameAr} className="border-b border-hairline/60 align-top">
                  <td className="py-2 pe-4">
                    <ExternalLink href={p.officialUrl}>{p.nameAr}</ExternalLink>
                  </td>
                  <td className="num py-2 pe-4">
                    <bdi dir="ltr">{p.publishedLicenseNo}</bdi>
                    <div>
                      <ExternalLink href={p.cmaRegistryUrl}>تحققي في سجل الهيئة</ExternalLink>
                    </div>
                  </td>
                  <td className="py-2 pe-4">{p.serviceExampleAr}</td>
                  <td className="py-2 pe-4">
                    {p.feeAndAccessNoteAr}{" "}
                    <ExternalLink href={p.feeSourceUrl}>جدول الرسوم</ExternalLink>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-taupe">
          رقم الترخيص كما نشرته الجهة — طابقيه بنفسكِ في سجل هيئة السوق المالية قبل فتح الحساب.
        </p>
      </Section>

      <Section id="execution" title="تنفيذ أول عملية بنفسكِ">
        <ul className="flex flex-col gap-2">
          {GUIDES.executionTutorials.map((t) => (
            <li key={t.id}>
              <details className="rounded-xl border border-hairline p-4">
                <summary className="tap cursor-pointer font-bold">{t.titleAr}</summary>
                <ol className="mt-3 flex flex-col gap-2 text-sm">
                  {t.steps.map((s) => (
                    <li key={s.phaseAr}>
                      <span className="font-semibold text-plum">{s.phaseAr}:</span>{" "}
                      {s.instructionAr}
                    </li>
                  ))}
                </ol>
                <div className="mt-3 text-sm">
                  <ExternalLink href={t.referenceUrl}>المرجع الرسمي</ExternalLink>
                </div>
              </details>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
