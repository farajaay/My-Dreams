# Next session — after Milestone 6 + polish pass

M1–M6 are done (see README status). The Lab tools are at `/lab/{profile,allocation,income,accelerator,stress,bridge}`.

Done in the polish pass:

- Accessibility: `e2e/a11y.spec.ts` runs axe (WCAG 2.1 AA) on all 29 routes, phone and desktop — all clean.
  Fixed: focusable, labelled scroll regions on wide tables; hidden charts no longer take focus; an invalid `<dl>`.
- Performance: Recharts now loads lazily (`WealthPlot`, `DonutPlot`). Lighthouse mobile on `/`: 76 → 86–90.
  Accessibility 100, best practices 100. SEO 60 is on purpose (`noindex` — private app).
- Bug: a manual price typed for today before noon Riyadh was stamped in the future and showed as «قديم». Fixed in `manualQuote`.

Open items, by priority:

1. Excel import beyond the profile sheet (dreams, wallet) with id matching and a preview (D47).
2. Allocation drift: compare the current holdings mix with the chosen strategy (education only, no trades).
3. Optional: let her save her Lab assumptions per vault (they reset on reload today).
4. Optional perf: preload the Cairo heading font (found late, ~470 ms); Lab tool pages score 74–79 on mobile.
5. Repository hygiene: keep the GitHub repository private; never commit real data.
