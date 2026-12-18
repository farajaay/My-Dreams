import Decimal from "decimal.js";

/** Engine-wide Decimal: 40 significant digits, half-up (Excel-compatible) rounding. */
export const D = Decimal.clone({ precision: 40, rounding: Decimal.ROUND_HALF_UP });
export type Dec = Decimal;
export type DecInput = Decimal.Value;
