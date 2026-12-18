"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType, SVGProps } from "react";
import { HUBS, type HubId } from "@/lib/navigation/hubs";
import { IconDream, IconHome, IconLab, IconLearn, IconLedger } from "@/components/ui/icons";

const ICONS: Record<HubId, ComponentType<SVGProps<SVGSVGElement>>> = {
  home: IconHome,
  dreams: IconDream,
  portfolio: IconLedger,
  learn: IconLearn,
  lab: IconLab,
};

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** Bottom tab bar on phones; right-side rail (RTL start) on large screens. */
export function HubNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="الأقسام الرئيسية"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-silk/95 backdrop-blur lg:sticky lg:top-6 lg:bottom-auto lg:self-start lg:rounded-[var(--radius-card)] lg:border lg:bg-silk lg:p-3 lg:shadow-[var(--shadow-card)]"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-5 lg:max-w-none lg:grid-cols-1 lg:gap-1">
        {HUBS.map((hub) => {
          const Icon = ICONS[hub.id];
          const active = isActive(pathname, hub.href);
          return (
            <li key={hub.id}>
              <Link
                href={hub.href}
                aria-current={active ? "page" : undefined}
                className={`tap flex flex-col items-center justify-center gap-0.5 px-1 pt-2 pb-1 text-[0.72rem] font-semibold transition-colors lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-4 lg:py-3 lg:text-[0.95rem] ${
                  active ? "text-plum lg:bg-petal" : "text-taupe hover:text-rosewood"
                }`}
              >
                <Icon className={active ? "text-rosewood" : undefined} />
                <span className="lg:hidden">{hub.shortLabel}</span>
                <span className="hidden lg:inline">{hub.label}</span>
                {active && (
                  <span
                    aria-hidden
                    className="mt-0.5 h-0.5 w-6 rounded-full bg-champagne lg:hidden"
                  />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
