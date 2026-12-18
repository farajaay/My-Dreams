"use client";

import { useState } from "react";
import { DreamForm } from "@/components/dreams/DreamForm";
import { Badge, btn, Notice, ProgressRing, VaultGate } from "@/components/ui/kit";
import { Money } from "@/components/ui/Money";
import { DREAM_CATEGORY_AR } from "@/lib/finance-engine/dreams";
import { roundHalalas, dec } from "@/lib/finance-engine/money";
import type { OverviewDream } from "@/lib/finance-engine/overview";
import { compoundYears } from "@/lib/finance-engine/rates";
import { formatDateAr, monthsAr, todayRiyadh } from "@/lib/format/date";
import { localizeDigits } from "@/lib/format/numbers";
import { usePrefs } from "@/lib/prefs/store";
import { updateVault } from "@/lib/vault/store";
import { useOverview } from "@/lib/vault/useOverview";

function renumber(list: OverviewDream[]): OverviewDream[] {
  return list.map((d, i) => ({ ...d, priority: i + 1 }));
}

export function DreamsGallery() {
  const st = useOverview();
  const { numerals, mode } = usePrefs();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  // Reserve roughly the gallery's height while the vault opens, so the tools below do not jump.
  if (st.status !== "ready")
    return (
      <div className="min-h-[70vh]">
        <VaultGate loading>{null}</VaultGate>
      </div>
    );
  const { doc, overview: o, id } = st;
  const active = [...doc.dreams]
    .filter((d) => !d.achievedAt)
    .sort((a, b) => a.priority - b.priority);
  const achieved = doc.dreams.filter((d) => d.achievedAt);
  const inflation = doc.profile.annualInflation;

  const save = (fn: (list: OverviewDream[]) => OverviewDream[]) =>
    updateVault(id, (d) => ({ ...d, dreams: fn(d.dreams) }));
  const move = (dreamId: string, delta: -1 | 1) =>
    save((list) => {
      const act = list.filter((d) => !d.achievedAt).sort((a, b) => a.priority - b.priority);
      const i = act.findIndex((d) => d.id === dreamId);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= act.length) return list;
      [act[i], act[j]] = [act[j]!, act[i]!];
      return [...renumber(act), ...list.filter((d) => d.achievedAt)];
    });

  return (
    <section id="gallery" aria-labelledby="gallery-h" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="gallery-h" className="text-xl font-bold text-plum">
          معرض أحلامي
        </h2>
        {editing !== "new" && (
          <button type="button" className={btn.primary} onClick={() => setEditing("new")}>
            أضيفي حلماً
          </button>
        )}
      </div>

      {editing === "new" && (
        <div className="card p-5">
          <DreamForm
            nextPriority={active.length + 1}
            onCancel={() => setEditing(null)}
            onSave={async (dream) => {
              await save((list) => [...list, dream]);
              setEditing(null);
            }}
          />
        </div>
      )}

      {active.length === 0 && editing !== "new" && (
        <Notice tone="whisper">لا توجد أحلام بعد. أضيفي أول حلم — ولو كان صغيراً.</Notice>
      )}

      <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {active.map((dream, idx) => {
          const view = o.dreams.find((v) => v.dream.id === dream.id);
          if (editing === dream.id) {
            return (
              <li key={dream.id} className="card p-5 lg:col-span-2">
                <DreamForm
                  initial={dream}
                  nextPriority={dream.priority}
                  onCancel={() => setEditing(null)}
                  onSave={async (u) => {
                    await save((list) => list.map((d) => (d.id === u.id ? u : d)));
                    setEditing(null);
                  }}
                />
              </li>
            );
          }
          const years = (view?.monthsLeft ?? 0) / 12;
          const inflated = roundHalalas(compoundYears(dec(dream.target), inflation, years));
          const plan = view?.plan;
          return (
            <li key={dream.id} className="card flex flex-col gap-4 p-5" data-testid="dream-card">
              <div className="flex items-start gap-4">
                <ProgressRing value={view?.progress ?? null} label={`تقدّم ${dream.name}`} />
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-bold text-ink">{dream.name}</h3>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <Badge>{DREAM_CATEGORY_AR[dream.category]}</Badge>
                    <Badge tone={dream.postponable ? "calm" : "attention"}>
                      {dream.postponable ? "مرن" : "موعد ثابت"}
                    </Badge>
                    <Badge tone="whisper">
                      أولوية {localizeDigits(String(dream.priority), numerals)}
                    </Badge>
                  </div>
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <dt className="text-taupe">المحجوز فعلاً</dt>
                <dd>
                  <Money value={view?.reservedActual ?? dream.reserved} size="sm" /> من{" "}
                  <Money value={dream.target} size="sm" />
                </dd>
                <dt className="text-taupe">الموعد</dt>
                <dd>
                  {formatDateAr(dream.deadline, numerals)} (
                  {view && view.monthsLeft > 0
                    ? `بعد ${monthsAr(view.monthsLeft, numerals)}`
                    : "حان"}
                  )
                </dd>
                <dt className="text-taupe">ادخار شهري له</dt>
                <dd>
                  <Money value={dream.plannedMonthly} size="sm" />
                </dd>
                {plan && (
                  <>
                    <dt className="text-taupe">الفجوة عند الموعد</dt>
                    <dd>
                      {plan.gap === 0n ? (
                        <span className="text-emerald">مكتمل بالخطة ✓</span>
                      ) : (
                        <Money value={plan.gap} size="sm" className="text-terracotta" />
                      )}
                    </dd>
                    <dt className="text-taupe">المطلوب شهرياً دون نمو</dt>
                    <dd>
                      {plan.requiredMonthly !== null ? (
                        <Money value={plan.requiredMonthly} size="sm" />
                      ) : (
                        "—"
                      )}
                    </dd>
                  </>
                )}
                {mode === "deep" && (
                  <>
                    <dt className="text-taupe">السعر مع التضخم (تقريبي)</dt>
                    <dd>
                      <Money value={inflated} size="sm" />
                    </dd>
                  </>
                )}
              </dl>
              {view && view.overCommitted > 0n && (
                <Notice tone="attention">
                  طلبتِ حجز مبلغ أكبر من النقد المتاح بعد الأمان والأحلام الأعلى أولوية — حجزنا{" "}
                  <Money value={view.reservedActual} size="sm" /> فقط.
                </Notice>
              )}
              {plan && plan.gap > 0n && plan.unrealisticReturn && !dream.postponable && (
                <Notice tone="risk">
                  سدّ هذه الفجوة يحتاج عائداً غير واقعي. الأهدأ: تمديد الموعد أو خفض السعر أو زيادة
                  الادخار.
                </Notice>
              )}
              <div className="flex flex-wrap gap-1">
                <button type="button" className={btn.ghost} onClick={() => setEditing(dream.id)}>
                  تعديل
                </button>
                <button
                  type="button"
                  className={btn.ghost}
                  disabled={idx === 0}
                  onClick={() => move(dream.id, -1)}
                  aria-label={`رفع أولوية ${dream.name}`}
                >
                  ↑ أولوية
                </button>
                <button
                  type="button"
                  className={btn.ghost}
                  disabled={idx === active.length - 1}
                  onClick={() => move(dream.id, 1)}
                  aria-label={`خفض أولوية ${dream.name}`}
                >
                  ↓ أولوية
                </button>
                <button
                  type="button"
                  className={btn.secondary}
                  onClick={() =>
                    save((list) =>
                      renumber(
                        list
                          .filter((d) => !d.achievedAt && d.id !== dream.id)
                          .sort((a, b) => a.priority - b.priority),
                      ).concat(
                        list.filter((d) => d.achievedAt),
                        [{ ...dream, achievedAt: todayRiyadh() }],
                      ),
                    )
                  }
                >
                  تحقق الحلم ✓
                </button>
                <button
                  type="button"
                  className={btn.danger}
                  onClick={() => {
                    if (window.confirm(`حذف «${dream.name}»؟`))
                      void save((list) => list.filter((d) => d.id !== dream.id));
                  }}
                >
                  حذف
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {achieved.length > 0 && (
        <details className="card p-5">
          <summary className="tap cursor-pointer font-bold text-emerald">
            أحلام تحققت ({achieved.length})
          </summary>
          <ul className="mt-3 flex flex-col gap-2">
            {achieved.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>
                  {d.name} — {formatDateAr(d.achievedAt!, numerals)}
                </span>
                <button
                  type="button"
                  className={btn.ghost}
                  onClick={() =>
                    save((list) =>
                      list.map((x) =>
                        x.id === d.id ? { ...x, achievedAt: null, priority: active.length + 1 } : x,
                      ),
                    )
                  }
                >
                  إرجاعه للقائمة
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
