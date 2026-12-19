# Next session — after Milestone 6, polish and performance passes

M1–M6 are done (see README status). The Lab tools are at `/lab/{profile,allocation,income,accelerator,stress,bridge}`.

## Done in the polish pass

- Accessibility: axe (WCAG 2.1 A/AA + best practice) is clean on all 30 routes, iPhone + desktop.
  Guarded by `e2e/a11y.spec.ts`. Lighthouse accessibility and best practices: 100.
- Charts load lazily (`WealthArea`, `DonutPie`); `/dreams` layout shift 0.178 → 0.012.
- Fixed: a manual price dated today and entered before noon Riyadh was flagged stale.

## Done in the performance pass

Lighthouse (simulated mobile, local `next start`): `/lab/allocation` 75 → 96–99, `/portfolio/holdings`
85 → 98–99. Three changes:

- Dexie loads on first vault access (`import("./db")` in `src/lib/vault/store.ts`), not on every page.
- The donut is plain SVG (`DonutPie.tsx`); Recharts (~100 KiB gz) no longer loads for it.
- Holdings and Allocation render their `PageHeader` outside the vault gate, so the server HTML has
  the LCP text. Before, the whole page waited for JS + IndexedDB (simulated LCP 4.4 s).

## Open items, by priority

1. Performance follow-ups. 12 more tools still return early with `<VaultGate>` before their
   static `PageHeader` (Profile, Accelerator, Stress, Bridge, Income Labs; Ledger, DCA, Products;
   Wallet, Afford; Roadmap, Lesson, Academy). Apply the same header-outside-the-gate change; check
   each header uses no vault data. `/` has TBT ~350 ms from the Recharts `WealthArea` chart (an SVG
   area chart would remove it). SEO 60 is `noindex`, by design.
2. Excel import beyond the profile sheet (dreams, wallet) with id matching and a preview (D47).
3. Allocation drift: compare the current holdings mix with the chosen strategy (education only, no trades).
4. Optional: let her save her Lab assumptions per vault (they reset on reload today).
5. Repository hygiene: keep the GitHub repository private; never commit real data.
