"use client";

import type { ReactNode } from "react";
import products from "@/data/kit/saudi-products.json";

/** D17: payment-gateway host held back until reviewed. */
export const HELD_BACK = new Set(["moyasar.sahmcapital.com"]);
const ALLOW = new Set<string>(
  (products.domainAllowlist as string[]).filter((d) => !HELD_BACK.has(d)),
);

export function isAllowedUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && ALLOW.has(u.hostname);
  } catch {
    return false;
  }
}

/** Official external link: allowlisted domain only, destination shown, no referrer, no parameters added. */
export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  if (!isAllowedUrl(href)) return <span className="text-taupe">{children} (رابط غير معتمد)</span>;
  const host = new URL(href).hostname;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex flex-wrap items-baseline gap-1 font-semibold text-rosewood underline decoration-champagne underline-offset-4 hover:text-plum"
    >
      {children}
      <bdi className="text-xs font-normal text-taupe" dir="ltr">
        ↗ {host}
      </bdi>
    </a>
  );
}
