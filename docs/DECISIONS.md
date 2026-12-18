# Decisions

| #   | Date       | Decision                                                                              | Why                                                                                                    |
| --- | ---------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| D1  | 2026-12-18 | Next.js 16.5 (brief said 15+), Tailwind 4, TypeScript 5.9 (not 7)                     | Latest stable; TS 7 native compiler not yet safe with Next's type-check.                               |
| D2  | 2026-12-18 | Fonts self-hosted via `@fontsource` instead of `next/font/google`                     | Works offline (PWA), no build-time network, identical rendering on all devices.                        |
| D3  | 2026-12-18 | Taupe `#7A6F73` → `#6E6367`; Terracotta `#B8612A` → `#A5541F`                         | Originals measure 4.22:1 on `#F3EFEA` and 3.97:1 on `#FDF2E4` — below WCAG AA 4.5:1.                   |
| D4  | 2026-12-18 | Money = `bigint` integer halalas; `decimal.js` only for ratios                        | Zero float drift; exact two-decimal display.                                                           |
| D5  | 2026-12-18 | Each vault is a separate IndexedDB database (`mmd_vault_demo` / `mmd_vault_personal`) | Isolation is physical, not a filter — no cross-vault leakage possible.                                 |
| D6  | 2026-12-18 | `تحديث البيانات` header button deferred to Milestone 4                                | No dead buttons: it appears only when the quotes pipeline exists.                                      |
| D7  | 2026-12-18 | Workbooks/PDFs are git-ignored                                                        | Repository is public; only extracted public product/lesson data is committed.                          |
| D8  | 2026-12-18 | Demo vault is the default; switching is one click and persistent                      | Spec: synthetic vault with an always-visible banner; personal vault starts empty («غير مُدخل بعد» ≠ 0). |
