"use client";

import { useState } from "react";
import { DREAM_CATEGORY_AR, type DreamCategory } from "@/lib/finance-engine/dreams";
import { ZERO } from "@/lib/finance-engine/money";
import type { OverviewDream } from "@/lib/finance-engine/overview";
import { addMonthsIso, todayRiyadh } from "@/lib/format/date";
import { moneyToInput } from "@/lib/format/parse";
import { ErrorSummary, Field, parseAll, SelectField } from "@/components/ui/form";
import { btn } from "@/components/ui/kit";

const SPEC = {
  name: "text",
  target: "money",
  deadline: "date",
  reserved: "money",
  monthly: "money",
} as const;
const LABELS = {
  name: "اسم الحلم",
  target: "السعر المستهدف",
  deadline: "الموعد",
  reserved: "المحجوز له الآن",
  monthly: "ادخار شهري له",
};

export function DreamForm({
  initial,
  nextPriority,
  onSave,
  onCancel,
  submitLabel = "حفظ الحلم",
}: {
  initial?: OverviewDream;
  nextPriority: number;
  onSave: (d: OverviewDream) => void | Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
}) {
  const [vals, setVals] = useState({
    name: initial?.name ?? "",
    target: moneyToInput(initial?.target ?? null),
    deadline: initial?.deadline ?? addMonthsIso(todayRiyadh(), 12),
    reserved: moneyToInput(initial?.reserved ?? null),
    monthly: moneyToInput(initial?.plannedMonthly ?? null),
  });
  const [category, setCategory] = useState<DreamCategory>(initial?.category ?? "other");
  const [postponable, setPostponable] = useState(initial?.postponable ?? true);
  const [submitted, setSubmitted] = useState(false);
  const parsed = parseAll(SPEC, vals);
  const errors: Record<string, string | undefined> = { ...parsed.errors };
  if (!parsed.data.name) errors.name = "اكتبي اسماً للحلم";
  if (!parsed.data.target || parsed.data.target <= 0n)
    errors.target = "السعر المستهدف مطلوب وأكبر من صفر";
  if (!parsed.data.deadline || parsed.data.deadline <= todayRiyadh())
    errors.deadline = "اختاري تاريخاً قادماً";
  const valid = Object.values(errors).every((e) => !e);
  const set = (k: keyof typeof vals) => (v: string) => setVals((s) => ({ ...s, [k]: v }));

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setSubmitted(true);
        if (!valid) return;
        const d = parsed.data;
        await onSave({
          id: initial?.id ?? `dr-${crypto.randomUUID()}`,
          name: d.name!,
          priority: initial?.priority ?? nextPriority,
          category,
          target: d.target!,
          reserved: d.reserved ?? ZERO,
          plannedMonthly: d.monthly ?? ZERO,
          deadline: d.deadline!,
          postponable,
          achievedAt: initial?.achievedAt ?? null,
        });
      }}
    >
      {submitted && <ErrorSummary errors={errors} labels={LABELS} />}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          kind="text"
          label={LABELS.name}
          value={vals.name}
          onChange={set("name")}
          error={submitted ? errors.name : undefined}
          required
          placeholder="مثلاً: عدسة بورتريه"
        />
        <SelectField
          label="التصنيف"
          value={category}
          onChange={setCategory}
          options={(Object.keys(DREAM_CATEGORY_AR) as DreamCategory[]).map((c) => ({
            value: c,
            label: DREAM_CATEGORY_AR[c],
          }))}
        />
        <Field
          label={LABELS.target}
          value={vals.target}
          onChange={set("target")}
          error={submitted ? errors.target : undefined}
          required
        />
        <Field
          kind="date"
          label={LABELS.deadline}
          value={vals.deadline}
          onChange={set("deadline")}
          error={submitted ? errors.deadline : undefined}
          required
        />
        <Field
          label={LABELS.reserved}
          value={vals.reserved}
          onChange={set("reserved")}
          error={submitted ? errors.reserved : undefined}
          hint="من نقدكِ المؤكد فقط — لن نحجز أكثر من المتاح."
        />
        <Field
          label={LABELS.monthly}
          value={vals.monthly}
          onChange={set("monthly")}
          error={submitted ? errors.monthly : undefined}
        />
      </div>
      <label className="tap flex items-center gap-3 text-sm">
        <input
          type="checkbox"
          checked={postponable}
          onChange={(e) => setPostponable(e.target.checked)}
          className="h-5 w-5 accent-[#8C4A64]"
        />
        يمكن تأجيل موعده لو احتجتُ
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={btn.primary}>
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" className={btn.ghost} onClick={onCancel}>
            إلغاء
          </button>
        )}
      </div>
    </form>
  );
}
