/**
 * Business-day calendars per venue (Tadawul, Saudi banks, US markets).
 * Dates are plain ISO "YYYY-MM-DD" days; arithmetic is done in UTC to avoid DST/timezone drift.
 * Weekday numbers follow JS: 0=Sun … 5=Fri, 6=Sat.
 */
export interface VenueCalendar {
  id: string;
  timezone: string;
  weekendDays: readonly number[];
  holidays: readonly string[];
  /** Local submission cutoff, e.g. "15:00". */
  cutoffLocal: string;
  validFrom: string;
  validThrough: string;
}

export class CalendarExpiredError extends Error {
  constructor(calendarId: string, date: string) {
    super(`Calendar ${calendarId} has no verified data for ${date}`);
    this.name = "CalendarExpiredError";
  }
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 86_400_000;

export function parseDay(iso: string): number {
  if (!ISO.test(iso)) throw new RangeError(`Invalid date ${iso}`);
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  const t = Date.UTC(y, m - 1, d);
  if (new Date(t).toISOString().slice(0, 10) !== iso) throw new RangeError(`Invalid date ${iso}`);
  return t;
}
export const formatDay = (t: number): string => new Date(t).toISOString().slice(0, 10);
export const addDays = (iso: string, n: number): string => formatDay(parseDay(iso) + n * DAY);
export const weekday = (iso: string): number => new Date(parseDay(iso)).getUTCDay();
export const daysBetween = (a: string, b: string): number =>
  Math.round((parseDay(b) - parseDay(a)) / DAY);

function assertCovered(cal: VenueCalendar, iso: string) {
  if (iso < cal.validFrom || iso > cal.validThrough) throw new CalendarExpiredError(cal.id, iso);
}

export function isBusinessDay(iso: string, cal: VenueCalendar): boolean {
  assertCovered(cal, iso);
  return !cal.weekendDays.includes(weekday(iso)) && !cal.holidays.includes(iso);
}

/** Same day if it is a business day, otherwise the next business day. */
export function onOrAfterBusinessDay(iso: string, cal: VenueCalendar): string {
  let d = iso;
  while (!isBusinessDay(d, cal)) d = addDays(d, 1);
  return d;
}

export function addBusinessDays(iso: string, n: number, cal: VenueCalendar): string {
  let d = iso;
  let left = n;
  while (left > 0) {
    d = addDays(d, 1);
    if (isBusinessDay(d, cal)) left--;
  }
  return d;
}

export interface SettlementStep {
  calendar: VenueCalendar;
  /** Business days this step takes on its own calendar (T+2, T+1, bank transfer days…). */
  lagDays: number;
  label: string;
}

export interface ArrivalTrace {
  tradeDate: string;
  steps: { label: string; starts: string; completes: string }[];
  arrives: string;
}

/** Forward: when do funds arrive if the first step is submitted on tradeDate (before cutoff)? */
export function arrivalFrom(tradeDate: string, chain: readonly SettlementStep[]): ArrivalTrace {
  if (chain.length === 0) throw new RangeError("empty settlement chain");
  const steps: ArrivalTrace["steps"] = [];
  let cursor = tradeDate;
  chain.forEach((step, i) => {
    const starts = i === 0 ? cursor : onOrAfterBusinessDay(cursor, step.calendar);
    if (i === 0 && !isBusinessDay(starts, step.calendar))
      throw new RangeError(`${starts} is not a trading day`);
    const completes = addBusinessDays(starts, step.lagDays, step.calendar);
    steps.push({ label: step.label, starts, completes });
    cursor = completes;
  });
  return { tradeDate, steps, arrives: cursor };
}

export interface LatestSubmission {
  tradeDate: string;
  cutoffLocal: string;
  timezone: string;
  trace: ArrivalTrace;
}

/** Backward scheduler: the LAST trade date whose funds still arrive on or before needBy. */
export function latestSubmission(
  needBy: string,
  chain: readonly SettlementStep[],
  searchDays = 60,
): LatestSubmission | null {
  const first = chain[0];
  if (!first) throw new RangeError("empty settlement chain");
  for (let back = 0; back <= searchDays; back++) {
    const candidate = addDays(needBy, -back);
    if (!isBusinessDay(candidate, first.calendar)) continue;
    const trace = arrivalFrom(candidate, chain);
    if (trace.arrives <= needBy) {
      return {
        tradeDate: candidate,
        cutoffLocal: first.calendar.cutoffLocal,
        timezone: first.calendar.timezone,
        trace,
      };
    }
  }
  return null;
}
