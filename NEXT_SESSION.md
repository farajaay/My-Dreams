# Next session — after Milestone 6 + polish pass

M1–M6 are done (see README status). The Lab tools are at `/lab/{profile,allocation,income,accelerator,stress,bridge}`.

Polish pass (done): axe (WCAG 2.1 AA + best practice) is clean on every route in light and dark; Lighthouse
accessibility and best practices are 100 on the audited routes. Page headers now render before the vault opens
(faster LCP), /dreams reserves space while loading (CLS 0.23 → 0.004), and a manual price typed before noon
Riyadh is no longer flagged stale. SEO "not crawlable" is intentional (`robots: noindex`).

Open items, by priority:

1. Excel import beyond the profile sheet (dreams, wallet) with id matching and a preview (D47).
2. Allocation drift: compare the current holdings mix with the chosen strategy (education only, no trades).
3. Optional: let her save her Lab assumptions per vault (they reset on reload today).
4. Optional perf: mobile TBT on `/` is ~430 ms (Recharts on the dashboard); lazy-load the charts if it matters.
5. Repository hygiene: keep the GitHub repository private; never commit real data.
