import { describe, expect, it } from "vitest";
import { orderStep } from "./progress";

describe("the guest's order steps", () => {
  it("has five steps: confirm, pay, preparing, on delivery (or ready to collect), delivered", () => {
    expect(orderStep("PLACED", "TO_STAY").steps).toEqual(["confirm", "pay", "preparing", "onTheWay", "done"]);
    expect(orderStep("PLACED", "TO_STAY")).toMatchObject({ at: 0 });
    expect(orderStep("ACCEPTED", "TO_STAY")).toMatchObject({ at: 1 });
    for (const s of ["PAID", "PREPARING", "READY", "COURIER_ASSIGNED"] as const) expect(orderStep(s, "TO_STAY")).toMatchObject({ at: 2 });
    expect(orderStep("OUT_FOR_DELIVERY", "DELIVERY")).toMatchObject({ at: 3 });
    expect(orderStep("READY", "PICKUP")).toMatchObject({ at: 3, pickup: true });
    expect(orderStep("DELIVERED", "TO_STAY")).toMatchObject({ at: 5 });
    expect(orderStep("FINISHED", "PICKUP")).toMatchObject({ at: 5 });
  });
});
