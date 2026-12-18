# Next session — Milestone 6: lab, backup, Excel bridge, polish

M1–M5 done (README status). Lab hub sections (`src/lib/navigation/hubs.ts`, hub `lab`): profile, allocation,
income, accelerator, stress, bridge — each currently a «قيد البناء» card with an anchor (kit routes point there, D36).

1. Profile (`/lab/profile`): edit every onboarding field after activation; personality answers; reset vault (confirm).
2. Allocation (`/lab/allocation`): target mix by horizon from `reservations.growthAllocation`; drift vs holdings; no trades.
3. Income & FI (`/lab/income`): passive-income coverage and years-to-independence (`project`, real return), 12% guardrail.
4. Accelerator (`/lab/accelerator`): extra monthly saving → months saved per dream (`planGoal`).
5. Stress lab (`/lab/stress`): kit `stressShocks` on the overview (cash/emergency first); Monte Carlo in a Web Worker (D22),
   float64 allowed only there; seeded RNG for reproducible tests.
6. Excel bridge (`/lab/bridge`): export the vault to .xlsx (sheet names matching the workbook) and import with a preview
   diff; never import into demo.
7. Encrypted backup: export/import a file encrypted with a passphrase (WebCrypto AES-GCM + PBKDF2); wrong passphrase →
   clear error; nothing leaves the device.
8. Polish: a11y pass (design:accessibility-review), Lighthouse PWA/perf, empty/error states, CI green.
