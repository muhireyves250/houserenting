import type { Fulfilment, OrderStatus } from "./rules";

export type GuestStep = "confirm" | "pay" | "cook" | "done";
const STEPS: GuestStep[] = ["confirm", "pay", "cook", "done"];

/**
 * The guest's four steps for an order's status: which one it's at (4 = all done), and what the cooking step says
 * now (preparing, then on its way, or ready to collect for pickup).
 */
export function orderStep(status: OrderStatus, fulfilment: Fulfilment): { steps: GuestStep[]; at: number; cookLabel: "preparing" | "onTheWay" | "readyToCollect" } {
  const at =
    status === "PLACED" ? 0 : status === "ACCEPTED" ? 1 : status === "DELIVERED" || status === "FINISHED" ? 4 : ["PAID", "PREPARING", "READY", "COURIER_ASSIGNED", "OUT_FOR_DELIVERY"].includes(status) ? 2 : 0;
  const cookLabel = status === "OUT_FOR_DELIVERY" ? "onTheWay" : status === "READY" && fulfilment === "PICKUP" ? "readyToCollect" : "preparing";
  return { steps: STEPS, at, cookLabel };
}
