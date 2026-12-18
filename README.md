# ثروتي وأحلامي — My Money, My Dreams 2.0

An Arabic-first, right-to-left, **local-first** Progressive Web App that turns the 30-sheet
«ثروتي وأحلامي 2.0» Excel system into a calm, luxurious private wealth & dreams planner.

> **Privacy by design** — all personal data stays in the browser (IndexedDB). No bank credentials,
> OTPs, Nafath approvals, broker connections or trade execution — ever.

## Status

| Milestone | Scope                                                                                                  | State   |
| --------- | ------------------------------------------------------------------------------------------------------ | ------- |
| 1         | Foundation, design system, PWA shell, 5 hubs, privacy blur, starter/deep modes, demo vs personal vault | ✅ done |
| 2         | Pure finance engine (`src/lib/finance-engine`) + audit fixtures A–P                                    | next    |
| 3         | Dashboard charts, onboarding, dreams, enjoyment wallet, purchase & decision labs                       | ✅ done |
| 4         | Market quotes API, product registry, ledger, XIRR, DCA, settlement calendar                            | ✅ done |
| 5         | Fund-selection wizard, 26 lessons, guides, scam shield, glossary, roadmap                              | next    |
| 6         | Profile, allocation, FI lab, stress lab, Excel bridge, encrypted backup, polish                        | planned |

## Stack

Next.js 16 (App Router) · React 19 · TypeScript strict · Tailwind CSS 4 (logical RTL utilities) ·
`decimal.js` + integer halalas · Dexie (IndexedDB, one physical database per vault) · Vitest · Playwright.

Fonts (Cairo, Tajawal, Amiri) are **self-hosted** via `@fontsource` (woff2 + woff) so they render the same on
iOS, Android, Windows and macOS — including offline — with system Arabic fallbacks.

## Setup

```bash
npm install
npm run dev          # http://localhost:3000
```

| Command                                                       | Purpose                                                |
| ------------------------------------------------------------- | ------------------------------------------------------ |
| `npm run lint` / `npm run typecheck` / `npm run format:check` | static checks                                          |
| `npm test`                                                    | Vitest unit tests                                      |
| `npm run build && npm run test:e2e`                           | production build + Playwright smoke (iPhone + desktop) |
| `npm run icons`                                               | regenerate PWA PNG icons from `public/icons/icon.svg`  |

Environment variables are **optional** — see `.env.example`. The app runs fully without them.

## Deploy (Vercel)

1. Import the repository in Vercel (framework: Next.js, no settings needed).
2. Optionally add `TWELVE_DATA_API_KEY` (server-only) to enable «تحديث البيانات». Without it the app works fully
   with dated manual prices; the quotes route answers `missing`, never a fake price.
3. Supabase sync is feature-flagged off; it is never required.

On iPhone: open the site in Safari → Share → «إضافة إلى الشاشة الرئيسية».

## Project layout

```
src/app/                 routes: / (لوحتي) · /dreams · /portfolio · /learn · /lab
src/components/shell/    header, mode/privacy/vault controls, hub navigation, demo banner
src/lib/finance-engine/  pure engine: money, rates, projection, goals, reservations, liquidity,
                         wallet, decisions, purchase cascade, calendars, quotes, ledger, XIRR
src/data/kit/            starter-kit data: 20 products, 26 lessons, 112 terms, guides, demo vault, fixtures
docs/starter-kit/        starter-kit reference code (not compiled; adapted in M4/M5)
src/lib/format/          exact Arabic/Western numeral & currency formatting
src/lib/prefs/           mode · privacy · numerals · active vault (localStorage)
src/lib/vault/           isolated IndexedDB vaults (demo / personal)
src/data/                synthetic demo vault (fictional figures only)
```

## Finance engine guarantees

- Money is `bigint` integer halalas; ratios use `decimal.js` (40 digits, half-up). No float money.
- Monthly rate = `(1+r)^(1/12) − 1`; contributions/withdrawals at month end; growth stops at depletion,
  shortfalls tracked separately; real return = `(1+n)/(1+i) − 1`.
- Growth is never assumed to close a goal gap — it is reported as a _required_ return and flagged above 12%.
- Reservations can never exceed available cash; internal transfers never change wealth; deposits are flows.
- Ledger is append-only and idempotent; corrections are reversals; oversells and negative cash are rejected.
- Exact unit sizing is blocked on stale/missing/foreign-currency quotes.
- Audit fixtures A–P read their expected values from `src/data/kit/demo-vault-and-tests.json`.

## Design tokens — «Atelier Velvet & Champagne»

Canvas `#FAF7F2` · Silk `#FFFFFF` · Plum `#4A2036` · Rosewood `#8C4A64` · Champagne `#C9A66B` ·
Ink `#2B2326` · Taupe `#6E6367`. Semantic surfaces: input `#FDF4ED`, calculated `#F3EFEA`,
verified `#EAF3EE`/`#1E5C47`, whisper `#F8EEF2`, attention `#FDF2E4`, risk `#F9E6E8`/`#9E2A3B`.
Deviations are listed in `docs/DECISIONS.md`.

## Disclaimer

هذه أداة تعليمية للتخطيط والفهم وليست توصية شراء شخصية.
