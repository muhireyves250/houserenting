import { describe, expect, it } from "vitest";
import { matchesLength, matchesSearch, matchesStay, pick, STAY_FILTERS } from "./booking-filters";

const row = (over: Partial<Parameters<typeof matchesStay>[0]> = {}) => ({
  reference: "SR-ABC123",
  status: "CONFIRMED",
  checkIn: "2026-11-29",
  checkOut: "2026-11-30",
  guestName: "Muhire Yves",
  guestPhone: "+250790835294",
  asks: false,
  ...over,
});

describe("host booking filters", () => {
  const today = "2026-11-29";
  it("groups stays: in now, arriving, upcoming, done, cancelled, with something to look at", () => {
    expect(matchesStay(row({ status: "CHECKED_IN" }), "now", today)).toBe(true);
    expect(matchesStay(row(), "arriving", today)).toBe(true);
    expect(matchesStay(row({ checkIn: "2026-12-02", checkOut: "2026-12-03" }), "upcoming", today)).toBe(true);
    expect(matchesStay(row({ checkIn: "2026-12-02" }), "arriving", today)).toBe(false);
    expect(matchesStay(row({ status: "NO_SHOW" }), "done", today)).toBe(true);
    expect(matchesStay(row({ status: "CANCELLED" }), "cancelled", today)).toBe(true);
    expect(matchesStay(row({ asks: true }), "asks", today)).toBe(true);
  });

  it("tells short stays from a month or more", () => {
    expect(matchesLength(row(), "short")).toBe(true);
    expect(matchesLength(row({ checkOut: "2027-05-29" }), "long")).toBe(true);
    expect(matchesLength(row({ checkOut: "2027-05-29" }), "short")).toBe(false);
  });

  it("searches by guest name, phone or reference", () => {
    expect(matchesSearch(row(), "yves")).toBe(true);
    expect(matchesSearch(row(), "0790 835")).toBe(true);
    expect(matchesSearch(row(), "abc1")).toBe(true);
    expect(matchesSearch(row(), "charles")).toBe(false);
    expect(matchesSearch(row(), "")).toBe(true);
  });

  it("only takes known choices from the link", () => {
    expect(pick("now", STAY_FILTERS, "all")).toBe("now");
    expect(pick("anything", STAY_FILTERS, "all")).toBe("all");
  });
});
