import { describe, expect, it } from "vitest";
import { orderStep } from "./progress";

describe("the guest's order steps", () => {
  it("has four steps: confirm, pay, prepare (then on its way), delivered", () => {
    expect(orderStep("PLACED", "TO_STAY")).toMatchObject({ at: 0 });
    expect(orderStep("ACCEPTED", "TO_STAY")).toMatchObject({ at: 1 });
    for (const s of ["PAID", "PREPARING", "READY", "COURIER_ASSIGNED"] as const) expect(orderStep(s, "TO_STAY")).toMatchObject({ at: 2, cookLabel: "preparing" });
    expect(orderStep("OUT_FOR_DELIVERY", "DELIVERY")).toMatchObject({ at: 2, cookLabel: "onTheWay" });
    expect(orderStep("READY", "PICKUP")).toMatchObject({ at: 2, cookLabel: "readyToCollect" });
    expect(orderStep("DELIVERED", "TO_STAY")).toMatchObject({ at: 4 });
    expect(orderStep("FINISHED", "PICKUP")).toMatchObject({ at: 4 });
  });
});
