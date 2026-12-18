/**
 * Monte Carlo of a portfolio path. STATISTICS ONLY → float64 allowed here (and in performance code).
 * Seeded and deterministic; results are ranges, never promises.
 */
export interface SimInput {
  startSar: number;
  monthlySar: number;
  annualReturn: number; // assumed mean, e.g. 0.06
  annualVol: number; // e.g. 0.12
  years: number;
  runs: number;
  seed: number;
  targetSar?: number;
}

export interface SimResult {
  years: number[];
  p10: number[];
  p50: number[];
  p90: number[];
  finalP10: number;
  finalP50: number;
  finalP90: number;
  contributed: number;
  probLoss: number;
  probTarget: number | null;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pct = (sorted: Float64Array, q: number) =>
  sorted[Math.min(sorted.length - 1, Math.floor(q * (sorted.length - 1)))]!;

export function simulate(s: SimInput): SimResult {
  if (s.runs < 1 || s.runs > 20000 || s.years < 1 || s.years > 50)
    throw new RangeError("runs 1..20000, years 1..50");
  const rnd = mulberry32(s.seed);
  const gauss = () => {
    let u = 0;
    while (u === 0) u = rnd();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd());
  };
  // Log-normal monthly steps matching the annual mean (arithmetic) and volatility.
  const sigmaM = s.annualVol / Math.sqrt(12);
  const muM = Math.log(1 + s.annualReturn) / 12 - (sigmaM * sigmaM) / 2;
  const byYear = Array.from({ length: s.years }, () => new Float64Array(s.runs));
  for (let r = 0; r < s.runs; r++) {
    let v = s.startSar;
    for (let m = 1; m <= s.years * 12; m++) {
      v = Math.max(0, v * Math.exp(muM + sigmaM * gauss()) + s.monthlySar);
      if (m % 12 === 0) byYear[m / 12 - 1]![r] = v;
    }
  }
  const sorted = byYear.map((a) => a.slice().sort());
  const last = sorted[s.years - 1]!;
  const contributed = s.startSar + s.monthlySar * 12 * s.years;
  const share = (f: (x: number) => boolean) =>
    last.reduce((n, x) => n + (f(x) ? 1 : 0), 0) / s.runs;
  return {
    years: sorted.map((_, i) => i + 1),
    p10: sorted.map((a) => pct(a, 0.1)),
    p50: sorted.map((a) => pct(a, 0.5)),
    p90: sorted.map((a) => pct(a, 0.9)),
    finalP10: pct(last, 0.1),
    finalP50: pct(last, 0.5),
    finalP90: pct(last, 0.9),
    contributed,
    probLoss: share((x) => x < contributed),
    probTarget: s.targetSar === undefined ? null : share((x) => x >= s.targetSar!),
  };
}
