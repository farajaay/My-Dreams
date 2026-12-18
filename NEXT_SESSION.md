# Next session — Milestone 4: live market data, product registry, ledger

M1–M3 are done (see README status). Kit data: `src/data/kit/`. Engine: `src/lib/finance-engine/` (calendar, quotes,
ledger, xirr already tested).

1. `/api/quotes` route (server only, `/api` is skipped by the service worker): provider adapter behind env keys in
   `.env.example`; on failure return `status: "missing"` — never `price: 0` (D16). Age-based staleness via `isQuoteStale`.
2. Header «تحديث البيانات» button (D6) wired to the route, with last-updated time per symbol.
3. Product registry page in `/portfolio` from `saudi-products.json`: status badges (verified/estimated/missing), official
   links via `ExternalLink` only, link-check workflow (owner marks “checked on date”).
4. Ledger UI: append-only buys/sells/dividends with reversals, average cost, realized/unrealized, XIRR card.
5. DCA planner + settlement calendar (`arrivalFrom`, `latestSubmission`; `CalendarExpiredError` → visible notice).
6. Exact unit sizing blocked when a quote is stale (`sizeOrder`).
7. E2E for each flow; keep `npm run lint && npm run typecheck && npm run format:check && npm test && npm run build &&
npm run test:e2e` green.
