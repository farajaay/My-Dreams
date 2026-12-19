# Next session — after Milestone 6 + polish pass

M1–M6 are done (see README status). The Lab tools are at `/lab/{profile,allocation,income,accelerator,stress,bridge}`.

## Done in the polish pass

- Accessibility: axe (WCAG 2.1 A/AA + best practice) is clean on all 30 routes, iPhone + desktop.
  Guarded by `e2e/a11y.spec.ts`. Lighthouse accessibility and best practices: 100.
- Charts load lazily (`WealthArea`, `DonutPie`); `/dreams` layout shift 0.178 → 0.012.
- Fixed: a manual price dated today and entered before noon Riyadh was flagged stale.

## Open items, by priority

1. Performance (partly done): Lighthouse mobile `/lab/allocation` 67 → 82–85, `/portfolio/holdings`
   80 → 85–86. Done: page header renders on the server before the vault gate (it was the LCP element,
   painted only after IndexedDB opened); header «تحديث البيانات» loads the quote client, ledger
   engine and product registry on click (−13 KiB gzip on every page but holdings). Left: simulated
   LCP ~3.5 s is Lantern counting every async script and font that finish before paint (observed
   LCP 87 ms). Header-before-gate now applies to every gated tool (HomeDashboard has no header;
   OnboardingWizard already renders one on the server). Next lever: Amiri 700 (98 KiB) loads on
   every page.
   SEO 60 is `noindex`, by design.
2. Excel import beyond the profile sheet (dreams, wallet) with id matching and a preview (D47).
3. Allocation drift: compare the current holdings mix with the chosen strategy (education only, no trades).
4. Optional: let her save her Lab assumptions per vault (they reset on reload today).
5. Repository hygiene: keep the GitHub repository private; never commit real data.
