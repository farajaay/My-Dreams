import { clampZero, min, sub, sum, ZERO, halalas, type Halalas } from "./money";

export interface ReservationRequest {
  id: string;
  /** 1 = highest priority */
  priority: number;
  requested: Halalas;
}

export interface Reservation {
  id: string;
  reserved: Halalas;
  unmet: Halalas;
}

export interface ReservationResult {
  reservations: Reservation[];
  totalReserved: Halalas;
  freeCash: Halalas;
}

/**
 * Reserve confirmed cash by priority. A reservation can never exceed what is still free,
 * so the sum of reservations can never exceed 100% of available cash (no double counting).
 */
export function reserveByPriority(
  available: Halalas,
  requests: readonly ReservationRequest[],
): ReservationResult {
  if (available < 0n) throw new RangeError("available cash cannot be negative");
  const ordered = [...requests].sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id));
  let free: Halalas = available;
  const reservations = ordered.map((r) => {
    if (r.requested < 0n) throw new RangeError(`negative reservation for ${r.id}`);
    const reserved = min(r.requested, free);
    free = sub(free, reserved);
    return { id: r.id, reserved, unmet: sub(r.requested, reserved) };
  });
  return { reservations, totalReserved: sum(reservations.map((r) => r.reserved)), freeCash: free };
}

/** Split a monthly plan equally; leftover halalas go to the highest priorities first. Exact. */
export function splitEqually(total: Halalas, ids: readonly string[]): Map<string, Halalas> {
  const out = new Map<string, Halalas>();
  if (ids.length === 0) return out;
  const n = BigInt(ids.length);
  const base = total / n;
  let rest = total % n;
  for (const id of ids) {
    out.set(id, halalas(base + (rest > 0n ? 1n : 0n)));
    if (rest > 0n) rest -= 1n;
  }
  return out;
}

/** Money free for long-term growth after reservations and the emergency reserve. */
export function growthAllocation(
  freeCash: Halalas,
  emergencyReserveShortfall: Halalas = ZERO,
): Halalas {
  return clampZero(sub(freeCash, emergencyReserveShortfall));
}
