import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "@/test/render";
import { PlaceSelect } from "./PlaceSelect";

const push = vi.hoisted(() => vi.fn());
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/host/orders" }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams("stay=now") }));

describe("PlaceSelect", () => {
  it("lists houses with something first, with counts, and keeps the other filters when one is chosen", async () => {
    const places = [
      { id: "a", title: "Apartment" },
      { id: "b", title: "Beach house" },
      { id: "c", title: "Cottage" },
    ];
    renderWithIntl(<PlaceSelect label="Choose a house" allLabel="All places" places={places} counts={{ all: 7, a: 0, b: 3, c: 4 }} />);
    const select = screen.getByLabelText("Choose a house");
    expect([...select.querySelectorAll("option")].map((o) => o.textContent)).toEqual(["All places (7)", "Cottage (4)", "Beach house (3)", "Apartment (0)"]);
    await userEvent.selectOptions(select, "b");
    expect(push).toHaveBeenCalledWith({ pathname: "/host/orders", query: { stay: "now", place: "b" } });
  });
});
