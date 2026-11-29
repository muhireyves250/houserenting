import { CalendarDays, Phone, Search } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { formatKigaliDateTime, formatStayDates } from "@/features/bookings/format";
import { StatusBadge } from "@/features/bookings/components/StatusBadge";
import { DeskButton } from "@/features/hosting/components/DeskButton";
import { requireWorkArea } from "@/features/hosting/work";
import { roomLabel } from "@/features/rooms/links";
import { todayISO } from "@/features/search/date-range";
import { UndoEarlyButton } from "@/features/stay/components/UndoEarlyButton";
import { db } from "@/lib/db";
import { FilterTabs } from "@/features/admin/components/ui";
import { PlaceSelect } from "@/features/hosting/components/PlaceSelect";
import { MAX_TABS } from "@/features/hosting/place-filter";
import { LENGTH_FILTERS, matchesLength, matchesSearch, matchesStay, pick, STAY_FILTERS, type LengthFilter, type StayFilter } from "@/features/hosting/booking-filters";

type Props = { searchParams: Promise<{ place?: string; stay?: string; length?: string; q?: string }> };

const iso = (d: Date) => d.toISOString().slice(0, 10);

/**
 * The bookings of the places someone owns (or manages): guest, dates, room and status, with check-in and check-out
 * (and undoing an early check-out). No money here, and payments are confirmed by VIIPA, never here.
 */
export default async function HostBookingsPage({ searchParams }: Props) {
  const { user, work } = await requireWorkArea("bookings", "/host/bookings");
  const params = await searchParams;
  const today = todayISO();
  const managed = work.places.filter((p) => p.role === "MANAGER").map((p) => p.listingId);
  const owned = await db.listing.findMany({ where: { hostId: user.id }, select: { id: true } });
  const listingIds = [...new Set([...owned.map((l) => l.id), ...managed])];
  const [t, tHost, tDesk, tBookings, tRooms, locale, rows] = await Promise.all([
    getTranslations("Host.bookings"),
    getTranslations("Host"),
    getTranslations("Host.desk"),
    getTranslations("Bookings"),
    getTranslations("Rooms"),
    getLocale(),
    db.booking.findMany({
      where: { listingId: { in: listingIds }, status: { in: ["PENDING_PAYMENT", "CONFIRMED", "CHECKED_IN", "COMPLETED", "NO_SHOW", "CANCELLED"] }, checkOut: { gte: new Date(Date.parse(`${today}T00:00:00Z`) - 60 * 86_400_000) } },
      orderBy: [{ checkIn: "desc" }],
      take: 400,
      select: {
        reference: true,
        status: true,
        checkIn: true,
        checkOut: true,
        endAt: true,
        guests: true,
        roomNumber: true,
        checkedOutEarlyAt: true,
        earlyCheckoutReason: true,
        earlyCheckoutAppeal: true,
        room: { select: { name: true } },
        guest: { select: { name: true, phone: true } },
        listing: { select: { id: true, title: true } },
        requests: { where: { status: "PENDING" }, select: { kind: true, reason: true } },
      },
    }),
  ]);

  // Filters: which house, which stays (in now, arriving, coming, done, cancelled, with something to look at), how long,
  // and a search; each keeps the others, and each choice shows how many bookings it has.
  const places = [...new Map(rows.map((b) => [b.listing.id, b.listing.title])).entries()].map(([id, title]) => ({ id, title })).sort((a, b) => a.title.localeCompare(b.title));
  const place = places.some((p) => p.id === params.place) ? params.place : undefined;
  const stay = pick<StayFilter>(params.stay, STAY_FILTERS, "all");
  const length = pick<LengthFilter>(params.length, LENGTH_FILTERS, "all");
  const q = typeof params.q === "string" ? params.q.slice(0, 60) : "";
  const asRow = (b: (typeof rows)[number]) => ({ reference: b.reference, status: b.status, checkIn: iso(b.checkIn), checkOut: iso(b.checkOut), guestName: b.guest.name, guestPhone: b.guest.phone, asks: b.requests.length > 0 || (b.checkedOutEarlyAt !== null && Boolean(b.earlyCheckoutAppeal)) });
  const keep = (b: (typeof rows)[number], skip: "place" | "stay" | "length" | null) => {
    const r = asRow(b);
    return (skip === "place" || !place || b.listing.id === place) && (skip === "stay" || matchesStay(r, stay, today)) && (skip === "length" || matchesLength(r, length)) && matchesSearch(r, q);
  };
  const shown = rows.filter((b) => keep(b, null));
  const link = (change: Record<string, string | undefined>) => {
    const query = Object.fromEntries(Object.entries({ place, stay: stay === "all" ? undefined : stay, length: length === "all" ? undefined : length, q: q || undefined, ...change }).filter((e): e is [string, string] => Boolean(e[1]) && e[1] !== "all"));
    return { pathname: "/host/bookings", query };
  };
  const count = (skip: "place" | "stay" | "length", test: (b: (typeof rows)[number]) => boolean) => rows.filter((b) => keep(b, skip) && test(b)).length;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[13px] text-muted">{t("intro")}</p>
      <div className="flex flex-col gap-2.5">
        {/* Search: guest, phone or reference (keeps the other filters). */}
        <form className="relative max-w-md" role="search">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input type="search" name="q" defaultValue={q} placeholder={t("filters.search")} aria-label={t("filters.search")} className="w-full rounded-full border border-line bg-surface py-2 pr-4 pl-10 text-[14px] text-ink outline-none focus:border-primary" />
          {place && <input type="hidden" name="place" value={place} />}
          {stay !== "all" && <input type="hidden" name="stay" value={stay} />}
          {length !== "all" && <input type="hidden" name="length" value={length} />}
        </form>
        {places.length > MAX_TABS ? (
          <PlaceSelect label={tHost("choosePlace")} allLabel={t("filters.allPlaces")} places={places} chosen={place} counts={{ all: count("place", () => true), ...Object.fromEntries(places.map((p) => [p.id, count("place", (b) => b.listing.id === p.id)])) }} />
        ) : places.length > 1 && (
          <FilterTabs
            items={[
              { label: t("filters.allPlaces"), href: link({ place: undefined }), on: !place, count: count("place", () => true) },
              ...places.map((p) => ({ label: p.title, href: link({ place: p.id }), on: place === p.id, count: count("place", (b) => b.listing.id === p.id) })),
            ]}
          />
        )}
        <FilterTabs
          items={STAY_FILTERS.map((s) => ({ label: t(`filters.stay.${s}`), href: link({ stay: s }), on: stay === s, count: count("stay", (b) => matchesStay(asRow(b), s, today)) }))}
        />
        <FilterTabs
          items={LENGTH_FILTERS.map((l) => ({ label: t(`filters.length.${l}`), href: link({ length: l }), on: length === l, count: count("length", (b) => matchesLength(asRow(b), l)) }))}
        />
      </div>
      {shown.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl bg-surface py-14 text-center ring-1 ring-line">
          <CalendarDays className="size-8 text-line-strong" aria-hidden="true" />
          <p className="text-[15px] font-semibold text-ink">{rows.length === 0 ? t("empty") : t("filters.none")}</p>
        </div>
      ) : (
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          {shown.map((b) => {
            const out = iso(b.checkOut);
            const canIn = b.status === "CONFIRMED" && iso(b.checkIn) <= today;
            return (
              <li key={b.reference} className="flex min-w-0 flex-col gap-2 rounded-2xl bg-surface p-3.5 ring-1 ring-line">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[14px] font-bold text-ink">{b.reference}</span>
                  <StatusBadge status={b.status} label={tBookings(`status.${b.status}`)} />
                  <span className="ml-auto text-[12px] text-muted">{formatStayDates(locale, iso(b.checkIn), out)}</span>
                </div>
                <p className="truncate text-[13px] text-ink">
                  <b className="font-semibold">{b.guest.name}</b>
                  {b.guest.phone && (
                    <a href={`tel:${b.guest.phone}`} className="ml-1.5 inline-flex items-center gap-1 text-primary hover:underline">
                      <Phone className="size-3.5" aria-hidden="true" />
                      {b.guest.phone}
                    </a>
                  )}
                  <span className="text-muted"> · {t("guests", { count: b.guests })}</span>
                </p>
                <p className="truncate text-[13px] text-muted">
                  {b.listing.title}
                  {b.room && ` · ${b.room.name}`}
                  {b.roomNumber && ` · ${roomLabel(b.roomNumber, (number) => tRooms("roomNumber", { number }))}`}
                </p>
                {/* A request waiting (leaving early, cancelling), and an early check-out with its reason and appeal. */}
                {b.requests.map((r, i) => (
                  <p key={i} className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[12px] text-amber-900">
                    {t(`request.${r.kind as "SHORTEN"}`)}: “{r.reason}”
                  </p>
                ))}
                {b.checkedOutEarlyAt && (
                  <p className="rounded-lg bg-red-50 px-2.5 py-1.5 text-[12px] text-red-900">
                    {t("early", { when: formatKigaliDateTime(locale, b.checkedOutEarlyAt), reason: b.earlyCheckoutReason ?? "" })}
                    {b.earlyCheckoutAppeal && <span className="block font-semibold">{t("appeal", { text: b.earlyCheckoutAppeal })}</span>}
                  </p>
                )}
                <div className="flex flex-wrap items-start justify-end gap-2">
                  {canIn && <DeskButton reference={b.reference} to="CHECKED_IN" label={tDesk("checkIn")} failed={tDesk("failed")} />}
                  {b.status === "CHECKED_IN" && <DeskButton reference={b.reference} to="COMPLETED" label={tDesk("checkOut")} failed={tDesk("failed")} early={out > today ? { question: tDesk("earlyQuestion"), confirm: tDesk("earlyConfirm") } : undefined} />}
                  {b.status === "COMPLETED" && b.checkedOutEarlyAt && b.endAt > new Date(Date.parse(`${today}T00:00:00Z`)) && <UndoEarlyButton reference={b.reference} />}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
