# Next session — after Milestone 6 + polish pass

M1–M6 are done (see README status). The Lab tools are at `/lab/{profile,allocation,income,accelerator,stress,bridge}`.

Open items, by priority:

Done (polish pass): `e2e/a11y.spec.ts` runs axe WCAG 2.1 AA on all 30 routes (phone + desktop) — all clean. Lighthouse: accessibility and best-practices 100 on sampled pages; /dreams CLS fixed (0.178 → 0.01). SEO 60 is intentional (`noindex`, private app). Manual prices typed before noon no longer show as "stale".

Remaining perf idea (optional): mobile LCP 3–5 s under Lighthouse throttling is mostly render-blocking CSS + fonts; consider `next/font/local` with preloading for Cairo/Tajawal Arabic subsets.

1. Excel import beyond the profile sheet (dreams, wallet) with id matching and a preview (D47).
2. Allocation drift: compare the current holdings mix with the chosen strategy (education only, no trades).
3. Optional: let her save her Lab assumptions per vault (they reset on reload today).
4. Repository hygiene: keep the GitHub repository private; never commit real data.
