# Next session — after allocation drift

M1–M6 are done (see README status). `main` holds everything up to the performance pass.
The Lab tools are at `/lab/{profile,allocation,income,accelerator,stress,bridge}`.

## Done so far

- Accessibility: axe (WCAG 2.1 A/AA + best practice) is clean on all 30 routes, iPhone + desktop.
  Guarded by `e2e/a11y.spec.ts`. Lighthouse accessibility and best practices: 100.
- Charts load lazily (`WealthArea`, `DonutPie`); `/dreams` layout shift 0.178 → 0.012.
- Performance: Lighthouse mobile `/lab/allocation` 67 → 82–85, `/portfolio/holdings` 80 → 85–86.
  - Every gated tool renders its `PageHeader` on the server, above `VaultGate`, so the header
    (the LCP element) paints before IndexedDB opens. Exceptions: HomeDashboard has no header;
    OnboardingWizard already server-renders the demo branch's header.
  - The header button «تحديث البيانات» imports `lib/market/client` (quote client, ledger replay,
    product registry) on click, via `refreshVaultQuotes`. Shared bundle −13 KiB gzip.
- Excel import now covers dreams and wallet (D48): id column on export, previewed adds/updates,
  never deletes; ledger stays export-only. Logic in `src/lib/bridge/excel.ts`.
- Allocation drift (D49) on `/lab/allocation`: ledger cash + priced positions by asset class vs. a
  strategy she picks (default: her effective band), ±5 points band. `allocationDrift` and
  `CATEGORY_CLASS` in `src/lib/finance-engine/lab.ts`; UI in `src/components/lab/AllocationDrift.tsx`,
  loaded with `next/dynamic` so the registry and ledger replay stay off first paint.
- Tests: 113 unit (vitest), 74 e2e (Playwright, iPhone + desktop), all passing.

## Conventions to keep

- New gated page: build `const header = (<PageHeader … />)` before the gate and render
  `{header}` in both the loading branch and the ready branch, inside the same wrapper element.
- Never import `lib/market/*`, `lib/vault/usePortfolio` or kit JSON from the shell
  (`src/components/shell/*`); they would load on every page.

## Measuring performance (if needed again)

- `npx next build && npx next start -p 3100`, then
  `npx -y lighthouse@12 http://localhost:3100/<route> --chrome-path=/opt/pw-browsers/chromium --chrome-flags="--headless=new --no-sandbox" --only-categories=performance`.
- Simulated LCP (~3.5 s) is Lantern counting every async script and font that finishes before
  paint; observed LCP is ~90 ms. Don't chase it further without a real-device reason.
- Stop the server with `pkill -f next-server` (a plain `next start` kill leaves it running).
- For a before/after, `git stash` and rebuild in place: a worktree with symlinked
  `node_modules` fails to build under Turbopack.

## Open items, by priority

1. Optional: let her save her Lab assumptions per vault, including the drift strategy choice and
   «توزيعي الخاص» (they reset on reload today).
2. Optional: show drift on the dashboard as a one-line nudge when any class is outside the band.
3. Optional performance: Amiri 700 (98 KiB) loads on every page; subset it or limit it to
   headings. SEO 60 is `noindex`, by design.
4. Repository hygiene: keep the GitHub repository private; never commit real data.
