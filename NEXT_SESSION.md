# Next session — Milestone 2: pure finance engine

1. Put the v2.0 zip contents in `docs/reference/` (git-ignored) — needed for audit fixtures A–J.
2. Build `src/lib/finance-engine/` (pure, `decimal.js`, integer halalas, worker-safe):
   compounding `(1+r)^(1/12)−1`, end-of-month flows, depletion & shortfall, real return,
   reservation engine (no double counting), enjoyment-wallet rollover, purchase cascade, scenario matrix,
   settlement calendar, stale-quote sizing guard.
3. Vitest suites for audit fixtures A–J + K–P.
4. Keep `npm run lint && npm run typecheck && npm test && npm run build && npm run test:e2e` green.
