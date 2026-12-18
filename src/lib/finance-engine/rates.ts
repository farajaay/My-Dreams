import { D, type Dec, type DecInput } from "./decimal";

/** Effective annual → effective monthly: (1 + r)^(1/12) − 1. */
export function monthlyRate(annual: DecInput): Dec {
  const a = new D(annual);
  if (a.lte(-1)) throw new RangeError("Annual rate must be greater than −100%");
  return a.plus(1).pow(new D(1).div(12)).minus(1);
}

/** Effective monthly → effective annual: (1 + m)^12 − 1. */
export function annualRate(monthly: DecInput): Dec {
  return new D(monthly).plus(1).pow(12).minus(1);
}

/** Real return: (1 + nominal) / (1 + inflation) − 1. Null when inflation is missing. */
export function realReturn(nominal: DecInput, inflation: DecInput | null | undefined): Dec | null {
  if (inflation === null || inflation === undefined) return null;
  return new D(nominal).plus(1).div(new D(inflation).plus(1)).minus(1);
}

/** Grow a value for a whole number of years at an effective annual rate. */
export function compoundYears(value: DecInput, annual: DecInput, years: number): Dec {
  return new D(value).times(new D(annual).plus(1).pow(years));
}
