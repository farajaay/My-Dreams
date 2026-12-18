/** Household overview for «لوحتي»: one pass, mutually exclusive buckets, no double counting. */
import type { Dec, DecInput } from "./decimal";
import { D } from "./decimal";
import type { Dream } from "./dreams";
import { planGoal, type GoalPlan } from "./goals";
import { add, clampZero, min, mulInt, shareOf, sub, sum, ZERO, type Halalas } from "./money";
import { project } from "./projection";
import { reserveByPriority } from "./reservations";
import { walletAsOf, type WalletLedgerInput, type WalletStatus } from "./wallet";
import { daysBetween } from "./calendar";

export interface OverviewProfile {
  confirmedCash: Halalas | null;
  investments: Halalas | null;
  gold: Halalas | null;
  debt: Halalas | null;
  monthlyEssentials: Halalas | null;
  monthlyCommitments: Halalas | null;
  emergencyMonths: number | null;
  monthlySavings: Halalas | null;
  monthlyEnjoyment: Halalas | null;
  assumedAnnualReturn: DecInput;
}

export interface OverviewDream extends Dream {
  achievedAt: string | null;
}

export interface OverviewInput {
  asOf: string;
  profile: OverviewProfile;
  dreams: readonly OverviewDream[];
  wallet: Omit<WalletLedgerInput, "monthlyAllocation"> | null;
}

export interface DreamView {
  dream: OverviewDream;
  reservedActual: Halalas;
  overCommitted: Halalas;
  progress: Dec | null;
  monthsLeft: number;
  plan: GoalPlan | null;
}

export interface Overview {
  missing: string[];
  netWorth: Halalas | null;
  invested: Halalas | null;
  monthlyNeed: Halalas | null;
  emergencyTarget: Halalas | null;
  emergencyHeld: Halalas;
  emergencyMonthsCovered: number | null;
  emergencyFull: boolean;
  wallet: WalletStatus | null;
  walletHeld: Halalas;
  dreamsReserved: Halalas;
  freeCash: Halalas;
  dreams: DreamView[];
  allocation: {
    key: "emergency" | "wallet" | "dreams" | "free" | "invested" | "gold";
    value: Halalas;
  }[];
  projection: { month: number; value: Halalas }[];
}

const v = (h: Halalas | null) => h ?? ZERO;

export function buildOverview(input: OverviewInput): Overview {
  const p = input.profile;
  const missing = (Object.keys(p) as (keyof OverviewProfile)[]).filter((k) => p[k] === null);
  const monthlyNeed =
    p.monthlyEssentials === null ? null : add(p.monthlyEssentials, v(p.monthlyCommitments));
  const emergencyTarget =
    monthlyNeed !== null && p.emergencyMonths !== null
      ? mulInt(monthlyNeed, p.emergencyMonths)
      : null;

  const cash = v(p.confirmedCash);
  // 1) emergency reserve is protected first
  const emergencyHeld = emergencyTarget === null ? ZERO : min(emergencyTarget, cash);
  let pool = sub(cash, emergencyHeld);
  // 2) the enjoyment wallet balance is hers — earmarked, never borrowed by dreams
  const wallet =
    input.wallet && p.monthlyEnjoyment !== null
      ? walletAsOf({ ...input.wallet, monthlyAllocation: p.monthlyEnjoyment }, input.asOf).current
      : null;
  const walletHeld = wallet ? min(wallet.availableNow, pool) : ZERO;
  pool = sub(pool, walletHeld);
  // 3) dream reservations by priority, capped by what is left
  const active = input.dreams.filter((d) => !d.achievedAt);
  const res = reserveByPriority(
    pool,
    active.map((d) => ({ id: d.id, priority: d.priority, requested: d.reserved })),
  );
  const byId = new Map(res.reservations.map((r) => [r.id, r]));

  const dreams = [...active]
    .sort((a, b) => a.priority - b.priority)
    .map((d): DreamView => {
      const r = byId.get(d.id);
      const reservedActual = r?.reserved ?? ZERO;
      const monthsLeft = Math.max(0, Math.round(daysBetween(input.asOf, d.deadline) / 30.44));
      return {
        dream: d,
        reservedActual,
        overCommitted: r?.unmet ?? ZERO,
        progress: shareOf(reservedActual, d.target),
        monthsLeft,
        plan:
          monthsLeft > 0
            ? planGoal({
                target: d.target,
                reserved: reservedActual,
                plannedMonthly: d.plannedMonthly,
                months: monthsLeft,
              })
            : null,
      };
    });

  const netWorth =
    p.confirmedCash === null ? null : sub(sum([cash, v(p.investments), v(p.gold)]), v(p.debt));

  // Projection: investments compound at the stated assumption; cash and savings earn nothing.
  const months = 24;
  const grown = project({
    start: v(p.investments),
    monthlyContribution: ZERO,
    monthlyWithdrawal: ZERO,
    annualRate: p.assumedAnnualReturn,
    months,
  });
  const base = sub(add(cash, v(p.gold)), v(p.debt));
  const projection =
    netWorth === null
      ? []
      : [{ month: 0, value: netWorth }].concat(
          grown.path.map((m) => ({
            month: m.month,
            value: sum([base, m.closing, mulInt(v(p.monthlySavings), m.month)]),
          })),
        );

  return {
    missing,
    netWorth,
    invested: p.investments,
    monthlyNeed,
    emergencyTarget,
    emergencyHeld,
    emergencyMonthsCovered:
      monthlyNeed && monthlyNeed > 0n ? Number(emergencyHeld / monthlyNeed) : null,
    emergencyFull: emergencyTarget !== null && emergencyHeld >= emergencyTarget,
    wallet,
    walletHeld,
    dreamsReserved: res.totalReserved,
    freeCash: clampZero(res.freeCash),
    dreams,
    allocation: [
      { key: "emergency" as const, value: emergencyHeld },
      { key: "wallet" as const, value: walletHeld },
      { key: "dreams" as const, value: res.totalReserved },
      { key: "free" as const, value: res.freeCash },
      { key: "invested" as const, value: v(p.investments) },
      { key: "gold" as const, value: v(p.gold) },
    ].filter((a) => a.value > 0n),
    projection,
  };
}

export type GuidanceTone = "calm" | "attention" | "risk";
export interface Guidance {
  whisper: string;
  actions: { text: string; tone: GuidanceTone; href?: string }[];
}

/** Calm, guilt-free daily guidance. Never urges trading. */
export function dailyGuidance(o: Overview, onboardingDone: boolean): Guidance {
  const actions: Guidance["actions"] = [];
  if (!onboardingDone)
    actions.push({
      text: "أكملي خطوات البداية الخمس لتظهر أرقامكِ الحقيقية.",
      tone: "attention",
      href: "/start",
    });
  if (o.emergencyTarget !== null && !o.emergencyFull) {
    actions.push({
      text: "احتياطي الأمان لم يكتمل بعد — الأولوية لإكماله قبل أي استثمار جديد.",
      tone: "risk",
    });
  }
  const over = o.dreams.filter((d) => d.overCommitted > 0n);
  if (over.length)
    actions.push({
      text: `حجوزات ${over.map((d) => d.dream.name).join("، ")} أكبر من النقد المتاح — راجعيها بهدوء.`,
      tone: "attention",
      href: "/dreams",
    });
  const soon = o.dreams.find((d) => d.monthsLeft <= 3 && d.plan && d.plan.gap > 0n);
  if (soon)
    actions.push({
      text: `موعد «${soon.dream.name}» قريب وما زالت فيه فجوة — قد يناسب تأجيله أو تعديل سعره.`,
      tone: "attention",
      href: "/dreams",
    });
  if (o.wallet && !o.wallet.withinBudget)
    actions.push({
      text: "صرفتِ من صندوق دلعكِ أكثر من رصيده هذا الشهر — لا بأس، الشهر القادم يبدأ من جديد.",
      tone: "attention",
      href: "/dreams/wallet",
    });
  if (actions.length === 0)
    actions.push({
      text: "لا تحتاجين لاتخاذ أي إجراء استثماري اليوم — خطتكِ تسير بهدوء.",
      tone: "calm",
    });

  let whisper = "تذكّري أن الاستثمار رحلة تراكمية تصنع حرية الغد، مع الحفاظ على متعة الحاضر.";
  if (o.wallet && o.wallet.availableNow > 0n)
    whisper = "صندوق دلعكِ جاهز لكِ — استمتعي فيه براحة بال؛ احتياطيكِ وأحلامكِ محسوبة بشكل مستقل.";
  if (!o.emergencyFull && o.emergencyTarget !== null)
    whisper = "الأمان أولاً: كل ريال يكمل احتياطيكِ يشتري لكِ هدوء بال لا يقدّر بثمن.";
  return { whisper, actions };
}

export const DEFAULT_ASSUMED_RETURN = new D("0.04");
