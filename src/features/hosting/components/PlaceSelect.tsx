"use client";

import { ChevronDown, House } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

/**
 * Choose a house from a dropdown (for people with many houses): "All houses" then the houses with something first,
 * each with its count. Keeps the page's other filters.
 */
export function PlaceSelect({ label, allLabel, places, chosen, counts }: { label: string; allLabel: string; places: { id: string; title: string }[]; chosen?: string; counts?: Record<string, number> & { all?: number } }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const n = (id: string) => (counts ? ` (${counts[id] ?? 0})` : "");
  // Houses with something to show first (most first), then the rest by name.
  const sorted = counts ? [...places].sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0) || a.title.localeCompare(b.title)) : places;
  return (
    <label className={cn("relative flex w-full max-w-md items-center", pending && "opacity-60")}>
      <span className="sr-only">{label}</span>
      <House className="pointer-events-none absolute left-3.5 size-4 text-primary" aria-hidden="true" />
      <select
        value={chosen ?? ""}
        onChange={(e) => {
          const next = new URLSearchParams(params.toString());
          if (e.target.value) next.set("place", e.target.value);
          else next.delete("place");
          const query = Object.fromEntries(next.entries());
          start(() => router.push({ pathname, query }));
        }}
        className={cn(
          "w-full appearance-none truncate rounded-full border bg-surface py-2.5 pr-10 pl-10 text-[14px] font-semibold text-ink outline-none focus:border-primary",
          chosen ? "border-primary" : "border-line",
        )}
      >
        <option value="">{`${allLabel}${counts?.all !== undefined ? ` (${counts.all})` : ""}`}</option>
        {sorted.map((p) => (
          <option key={p.id} value={p.id}>
            {`${p.title}${n(p.id)}`}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3.5 size-4 text-muted" aria-hidden="true" />
    </label>
  );
}
