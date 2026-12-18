# Next session — Milestone 3: dashboard, onboarding, dreams & decision labs

Engine is ready (`src/lib/finance-engine/`, 50 tests incl. fixtures A–P). Kit data is in `src/data/kit/`.

1. Switch the demo dashboard to the kit demo vault (`fixtures.ts` → `demoDreams()`, profile, dalai wallet).
2. Recharts: wealth projection area chart (labelled projection — no invented history) + allocation donut, with table fallbacks.
3. Personal vault: 5-step onboarding (missing ≠ 0), persisted in the personal Dexie DB.
4. Dreams hub: gallery (category tags, reservations via `reserveByPriority`, `planGoal`), صندوق دلعي
   (`walletStatus`/`rolloverSchedule`), هل أقدر أشتريها؟ (`assessPurchase`), مقارنة قراراتي (`compareDecisions`),
   car / gold / photography planners.
5. Run engine in a Web Worker for heavy projections.
6. Keep `npm run lint && npm run typecheck && npm test && npm run build && npm run test:e2e` green.
