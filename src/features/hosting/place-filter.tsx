import { getTranslations } from "next-intl/server";
import { FilterTabs } from "@/features/admin/components/ui";
import { db } from "@/lib/db";
import { PlaceSelect } from "./components/PlaceSelect";

/** More houses than this show as a dropdown instead of tabs. */
export const MAX_TABS = 3;

/** Every house someone owns or works at (not archived), for filtering their dashboard pages. */
export function myPlaces(userId: string) {
  return db.listing.findMany({ where: { OR: [{ hostId: userId }, { team: { some: { userId } } }], status: { not: "ARCHIVED" } }, orderBy: { title: "asc" }, select: { id: true, title: true } });
}

/** The chosen house, only when it is one of theirs. */
export const chosenPlace = (places: { id: string }[], place: string | undefined) => (place && places.some((p) => p.id === place) ? place : undefined);

/**
 * Filter by house, shown only with more than one: a few houses as tabs ("All places" then one per house, with how
 * many items each has); many houses as one dropdown, which stays easy to read.
 */
export async function PlaceFilter({ path, places, chosen, counts }: { path: string; places: { id: string; title: string }[]; chosen?: string; counts?: Record<string, number> & { all?: number } }) {
  if (places.length < 2) return null;
  const t = await getTranslations("Host");
  if (places.length > MAX_TABS) return <PlaceSelect label={t("choosePlace")} allLabel={t("allPlaces")} places={places} chosen={chosen} counts={counts} />;
  return (
    <FilterTabs
      items={[
        { label: t("allPlaces"), href: path, on: !chosen, count: counts?.all },
        ...places.map((p) => ({ label: p.title, href: { pathname: path, query: { place: p.id } }, on: chosen === p.id, count: counts?.[p.id] })),
      ]}
    />
  );
}
