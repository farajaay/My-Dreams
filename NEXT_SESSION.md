# Next session — after Milestone 6 + polish pass

M1–M6 are done (see README status). The Lab tools are at `/lab/{profile,allocation,income,accelerator,stress,bridge}`.

## Done in the polish pass

- Accessibility: axe (WCAG 2.1 A/AA + best practice) is clean on all 30 routes, iPhone + desktop.
  Guarded by `e2e/a11y.spec.ts`. Lighthouse accessibility and best practices: 100.
- Charts load lazily (`WealthArea`, `DonutPie`); `/dreams` layout shift 0.178 → 0.012.
- Fixed: a manual price dated today and entered before noon Riyadh was flagged stale.

## Open items, by priority

1. Performance: `/lab/allocation` and `/portfolio/holdings` score 80–85 in Lighthouse (simulated
   mobile LCP ~4.4 s; observed ~0.3 s). Cause: first-load JS (~90–130 KiB unused). Split heavy
   client code (Excel libraries, engine parts) with `next/dynamic`. SEO 60 is `noindex`, by design.
2. Excel import beyond the profile sheet (dreams, wallet) with id matching and a preview (D47).
3. Allocation drift: compare the current holdings mix with the chosen strategy (education only, no trades).
4. Optional: let her save her Lab assumptions per vault (they reset on reload today).
5. Repository hygiene: keep the GitHub repository private; never commit real data.
