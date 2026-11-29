/** Filters for a host's bookings list: which stays, how long, and a search. */
export const STAY_FILTERS = ["all", "now", "arriving", "upcoming", "done", "cancelled", "asks"] as const;
export type StayFilter = (typeof STAY_FILTERS)[number];
export const LENGTH_FILTERS = ["all", "short", "long"] as const;
export type LengthFilter = (typeof LENGTH_FILTERS)[number];

/** A month or more counts as a long stay. */
export const LONG_STAY_NIGHTS = 28;

type Row = {
  reference: string;
  status: string;
  checkIn: string;
  checkOut: string;
  guestName: string;
  guestPhone: string | null;
  /** A pending request (leaving early, cancelling) or an early check-out to look at. */
  asks: boolean;
};

const nights = (r: Row) => Math.round((Date.parse(`${r.checkOut}T00:00:00Z`) - Date.parse(`${r.checkIn}T00:00:00Z`)) / 86_400_000);

export function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

/** Which stay group a booking is in today. */
export function matchesStay(r: Row, stay: StayFilter, today: string): boolean {
  switch (stay) {
    case "all":
      return true;
    case "now":
      return r.status === "CHECKED_IN";
    case "arriving":
      return r.status === "CONFIRMED" && r.checkIn <= today;
    case "upcoming":
      return (r.status === "CONFIRMED" || r.status === "PENDING_PAYMENT") && r.checkIn > today;
    case "done":
      return r.status === "COMPLETED" || r.status === "NO_SHOW";
    case "cancelled":
      return r.status === "CANCELLED";
    case "asks":
      return r.asks;
  }
}

export function matchesLength(r: Row, length: LengthFilter): boolean {
  return length === "all" || (length === "long" ? nights(r) >= LONG_STAY_NIGHTS : nights(r) < LONG_STAY_NIGHTS);
}

/** Guest name, phone (digits anywhere) or booking reference. */
export function matchesSearch(r: Row, q: string): boolean {
  const text = q.trim().toLowerCase();
  if (!text) return true;
  const digits = text.replace(/\D/g, "");
  return (
    r.reference.toLowerCase().includes(text) ||
    r.guestName.toLowerCase().includes(text) ||
    (digits.length >= 3 && (r.guestPhone ?? "").replace(/\D/g, "").includes(digits))
  );
}
