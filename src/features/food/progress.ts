import type { Fulfilment, OrderStatus } from "./rules";

export type GuestStep = "confirm" | "pay" | "preparing" | "onTheWay" | "done";
const STEPS: GuestStep[] = ["confirm", "pay", "preparing", "onTheWay", "done"];

/**
 * The guest's five steps for an order's status: the restaurant confirms, they pay, it's prepared, it's on delivery
 * (or ready to collect, for pickup), and it's delivered. `at` is the current step (5 = all done).
 */
export function orderStep(status: OrderStatus, fulfilment: Fulfilment): { steps: GuestStep[]; at: number; pickup: boolean } {
  const pickup = fulfilment === "PICKUP";
  const at =
    status === "PLACED"
      ? 0
      : status === "ACCEPTED"
        ? 1
        : status === "PAID" || status === "PREPARING" || (status === "READY" && !pickup) || status === "COURIER_ASSIGNED"
          ? 2
          : status === "OUT_FOR_DELIVERY" || (status === "READY" && pickup)
            ? 3
            : status === "DELIVERED" || status === "FINISHED"
              ? 5
              : 0;
  return { steps: STEPS, at, pickup };
}
