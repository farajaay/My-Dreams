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
| 3         | Dashboard charts, onboarding, dreams, enjoyment wallet, purchase & decision labs                       | planned |
| 4         | Market quotes API, product registry, ledger, XIRR, DCA, settlement calendar                            | planned |
| 5         | Fund-selection wizard, 26 lessons, guides, scam shield, glossary, roadmap                              | planned |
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
2. Optionally add the market-data keys from `.env.example` (Milestone 4).
3. Supabase sync is feature-flagged off; it is never required.

On iPhone: open the site in Safari → Share → «إضافة إلى الشاشة الرئيسية».

## Project layout

```
src/app/                 routes: / (لوحتي) · /dreams · /portfolio · /learn · /lab
src/components/shell/    header, mode/privacy/vault controls, hub navigation, demo banner
src/lib/finance-engine/  pure money maths (no I/O, no DOM)
src/lib/format/          exact Arabic/Western numeral & currency formatting
src/lib/prefs/           mode · privacy · numerals · active vault (localStorage)
src/lib/vault/           isolated IndexedDB vaults (demo / personal)
src/data/                synthetic demo vault (fictional figures only)
```

## Design tokens — «Atelier Velvet & Champagne»

Canvas `#FAF7F2` · Silk `#FFFFFF` · Plum `#4A2036` · Rosewood `#8C4A64` · Champagne `#C9A66B` ·
Ink `#2B2326` · Taupe `#6E6367`. Semantic surfaces: input `#FDF4ED`, calculated `#F3EFEA`,
verified `#EAF3EE`/`#1E5C47`, whisper `#F8EEF2`, attention `#FDF2E4`, risk `#F9E6E8`/`#9E2A3B`.
Deviations are listed in `docs/DECISIONS.md`.

## Disclaimer

هذه أداة تعليمية للتخطيط والفهم وليست توصية شراء شخصية.
