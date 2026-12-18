"use client";

import { useId, type ReactNode } from "react";
import type { Halalas } from "@/lib/finance-engine/money";
import { parseDecimal, parseInteger, parseMoney, parsePercent } from "@/lib/format/parse";

export type FieldKind = "money" | "int" | "pct" | "decimal" | "text" | "date";
type Out<K extends FieldKind> = K extends "money" ? Halalas : K extends "int" ? number : string;
export type Parsed<S extends Record<string, FieldKind>> = { [K in keyof S]: Out<S[K]> | null };

/** Parse a whole form. Returns typed values (null = not entered) and Arabic error messages. */
export function parseAll<S extends Record<string, FieldKind>>(
  spec: S,
  vals: Record<keyof S, string>,
) {
  const data = {} as Parsed<S>;
  const errors: Partial<Record<keyof S, string>> = {};
  for (const key of Object.keys(spec) as (keyof S)[]) {
    const raw = vals[key] ?? "";
    const kind = spec[key];
    const r =
      kind === "money"
        ? parseMoney(raw)
        : kind === "int"
          ? parseInteger(raw)
          : kind === "pct"
            ? parsePercent(raw)
            : kind === "decimal"
              ? parseDecimal(raw)
              : { ok: true as const, value: raw.trim() === "" ? null : raw.trim() };
    if (r.ok) (data as Record<keyof S, unknown>)[key] = r.value;
    else errors[key] = r.error;
  }
  return { data, errors, valid: Object.keys(errors).length === 0 };
}

interface FieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  kind?: FieldKind;
  hint?: ReactNode;
  error?: string;
  suffix?: string;
  required?: boolean;
  placeholder?: string;
  className?: string;
}

export function Field({
  label,
  value,
  onChange,
  kind = "money",
  hint,
  error,
  suffix,
  required,
  placeholder,
  className = "",
}: FieldProps) {
  const id = useId();
  const sfx = suffix ?? (kind === "money" ? "ر.س" : kind === "pct" ? "٪" : undefined);
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={id} className="text-sm font-semibold text-ink">
        {label}
        {required && <span className="text-crimson"> *</span>}
      </label>
      <div
        className={`flex items-center rounded-xl border bg-input focus-within:ring-2 focus-within:ring-champagne ${error ? "border-crimson" : "border-hairline"}`}
      >
        <input
          id={id}
          type={kind === "date" ? "date" : "text"}
          inputMode={
            kind === "money" || kind === "pct" || kind === "decimal"
              ? "decimal"
              : kind === "int"
                ? "numeric"
                : undefined
          }
          dir={kind === "text" ? "rtl" : "ltr"}
          value={value}
          placeholder={placeholder ?? (kind === "text" || kind === "date" ? undefined : "غير مُدخل")}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
          className={`tap num w-full min-w-0 bg-transparent px-3 py-2 text-base text-ink outline-none placeholder:text-taupe/70 ${kind === "text" ? "text-right" : "text-left"}`}
        />
        {sfx && <span className="ps-1 pe-3 text-sm text-taupe">{sfx}</span>}
      </div>
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-taupe">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="text-xs font-semibold text-crimson">
          {error}
        </p>
      )}
    </div>
  );
}

export function SelectField<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-semibold text-ink">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="tap rounded-xl border border-hairline bg-input px-3 py-2 text-base text-ink focus:ring-2 focus:ring-champagne focus:outline-none"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function ErrorSummary({
  errors,
  labels,
}: {
  errors: Record<string, string | undefined>;
  labels: Record<string, string>;
}) {
  const list = Object.entries(errors).filter(([, v]) => v);
  if (list.length === 0) return null;
  return (
    <div
      role="alert"
      className="rounded-xl border border-crimson/30 bg-garnet p-4 text-sm text-crimson"
    >
      <p className="font-bold">راجعي هذه الحقول قبل الحساب:</p>
      <ul className="mt-1 list-disc ps-5">
        {list.map(([k, v]) => (
          <li key={k}>
            {labels[k] ?? k}: {v}
          </li>
        ))}
      </ul>
    </div>
  );
}
