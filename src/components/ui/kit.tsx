"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type Decimal from "decimal.js";
import { formatPercent } from "@/lib/format/numbers";
import { usePrefs } from "@/lib/prefs/store";

export type Tone = "calm" | "verified" | "whisper" | "attention" | "risk";

const toneClass: Record<Tone, string> = {
  calm: "bg-calc text-ink border-hairline",
  verified: "bg-sage text-emerald border-emerald/20",
  whisper: "bg-petal text-ink border-rosewood/20",
  attention: "bg-apricot text-terracotta border-terracotta/20",
  risk: "bg-garnet text-crimson border-crimson/20",
};

export function Notice({
  tone = "calm",
  title,
  children,
  role,
}: {
  tone?: Tone;
  title?: string;
  children: ReactNode;
  role?: "status" | "alert";
}) {
  return (
    <div role={role} className={`rounded-xl border p-4 text-sm ${toneClass[tone]}`}>
      {title && <p className="mb-1 font-bold">{title}</p>}
      <div>{children}</div>
    </div>
  );
}

export function Badge({ tone = "calm", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${toneClass[tone]}`}
    >
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  term,
  intro,
  back,
  glossary,
}: {
  title: string;
  term?: string;
  intro?: ReactNode;
  back?: { href: string; label: string };
  /** Arabic glossary term to explain this page's key idea. */
  glossary?: string;
}) {
  return (
    <header className="flex flex-col gap-1">
      {back && (
        <Link
          href={back.href}
          className="tap inline-flex w-fit items-center gap-1 text-sm font-semibold text-rosewood hover:text-plum"
        >
          <span aria-hidden>→</span> {back.label}
        </Link>
      )}
      <h1 className="text-2xl font-extrabold text-plum sm:text-3xl">
        {title}
        {term && <bdi className="term font-normal">{term}</bdi>}
      </h1>
      {intro && <p className="max-w-3xl text-taupe">{intro}</p>}
      {glossary && (
        <Link
          href={`/learn/glossary?q=${encodeURIComponent(glossary)}`}
          className="w-fit text-sm font-semibold text-rosewood underline decoration-champagne underline-offset-4"
        >
          ما معنى «{glossary}»؟
        </Link>
      )}
    </header>
  );
}

export function Section({
  title,
  children,
  className = "",
  id,
}: {
  title?: string;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section aria-label={title} id={id} className={`card p-5 sm:p-6 ${className}`}>
      {title && <h2 className="mb-4 text-lg font-bold">{title}</h2>}
      {children}
    </section>
  );
}

export function Stat({
  label,
  children,
  tone,
}: {
  label: string;
  children: ReactNode;
  tone?: Tone;
}) {
  return (
    <div
      className={`flex flex-col gap-1 rounded-xl border p-3 ${tone ? toneClass[tone] : "border-hairline bg-calc"}`}
    >
      <span className="text-xs font-semibold text-taupe">{label}</span>
      <span className="text-ink">{children}</span>
    </div>
  );
}

export function ProgressRing({
  value,
  size = 64,
  label,
}: {
  value: Decimal | null;
  size?: number;
  label: string;
}) {
  const { numerals } = usePrefs();
  const pct = value ? Math.min(1, Math.max(0, value.toNumber())) : 0;
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label}: ${value ? formatPercent(value, numerals, 0) : "—"}`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--color-calc)"
          strokeWidth="6"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#ring)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
        <defs>
          <linearGradient id="ring" x1="0" x2="1">
            <stop offset="0" stopColor="#8C4A64" />
            <stop offset="1" stopColor="#C9A66B" />
          </linearGradient>
        </defs>
      </svg>
      <span className="num absolute inset-0 grid place-items-center text-xs font-bold text-rosewood">
        {value ? formatPercent(value, numerals, 0) : "—"}
      </span>
    </div>
  );
}

export function Bar({ value, label }: { value: Decimal | null; label: string }) {
  const pct = value ? Math.round(Math.min(1, Math.max(0, value.toNumber())) * 100) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className="h-2.5 w-full overflow-hidden rounded-full bg-calc"
    >
      <div
        className="h-full rounded-full bg-gradient-to-l from-champagne to-rosewood"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export const btn = {
  primary:
    "tap inline-flex items-center justify-center gap-2 rounded-full bg-plum px-5 text-sm font-semibold text-white transition-colors hover:bg-rosewood disabled:opacity-50",
  secondary:
    "tap inline-flex items-center justify-center gap-2 rounded-full border border-champagne bg-silk px-5 text-sm font-semibold text-plum transition-colors hover:bg-petal",
  ghost:
    "tap inline-flex items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold text-rosewood hover:text-plum",
  danger:
    "tap inline-flex items-center justify-center gap-2 rounded-full border border-crimson/30 px-4 text-sm font-semibold text-crimson hover:bg-garnet",
};

export function VaultGate({ children, loading }: { children: ReactNode; loading: boolean }) {
  if (loading) {
    return (
      <p role="status" className="py-10 text-center text-taupe">
        نفتح خزنتكِ على هذا الجهاز…
      </p>
    );
  }
  return <>{children}</>;
}

/**
 * Horizontally scrollable wrapper for wide tables. It is a labelled, focusable region so
 * keyboard users can scroll it with the arrow keys (WCAG 2.1.1, axe scrollable-region-focusable).
 */
export function ScrollTable({
  label,
  className = "",
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className={`relative overflow-x-auto ${className}`.trim()}
    >
      {children}
    </div>
  );
}
