# Next session — Milestone 5: learn & choose

M1–M4 done (README status). Kit data in `src/data/kit/`: `academy-lessons.json`, `financial-glossary.json`,
`guides-and-safety.json`, `saudi-products.json` (`wizardConfig`, `starterPaths`, `verifiedSources`).
Reference logic: `docs/starter-kit/finance-wizard.ts.txt` (adapt, do not trust as-is).

1. Fund-selection wizard (`/learn/wizard`): 4 questions from `wizardConfig`; rank registry products by horizon,
   rigid deadline, risk comfort; explain every ranking reason; disclaimer; link to `/portfolio/products`.
2. Academy (`/learn/academy`): 26 lessons with progress stored in the vault doc; starter vs deep content.
3. Guides (`/learn/guides`): step-by-step account/fund guides with official links via `ExternalLink` only.
4. Scam shield (`/learn/scam`): red-flag checklist + «هل هذا احتيال؟» quick check; never asks for credentials.
5. Glossary (`/learn/glossary`): searchable (Arabic digit/diacritic-insensitive), linked from terms in tools.
6. Roadmap (`/learn/roadmap`): starter paths with progress.
7. Hub hrefs for each section, e2e per page, 360px overflow list updated; keep lint/typecheck/format/test/build/e2e green.
