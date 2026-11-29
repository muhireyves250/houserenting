import { Bike, Check, ChefHat, CookingPot, PartyPopper, Wallet, type LucideIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { cn } from "@/lib/cn";
import { orderStep, type GuestStep } from "../progress";
import type { Fulfilment, OrderStatus } from "../rules";

const ICONS: Record<GuestStep, LucideIcon> = { confirm: ChefHat, pay: Wallet, preparing: CookingPot, onTheWay: Bike, done: PartyPopper };

/**
 * Where the order is, in five plain steps for the guest: the restaurant confirms, they pay, it's prepared, it's on
 * delivery (or ready to collect), and it's delivered. Done steps are ticked, the current one highlighted.
 */
export async function OrderProgress({ status, fulfilment = "TO_STAY" }: { status: OrderStatus; fulfilment?: Fulfilment; payFirst?: { paid: boolean } | null }) {
  const t = await getTranslations("Food.progress");
  const { steps, at, pickup } = orderStep(status, fulfilment);
  const finished = at === steps.length;
  return (
    <ol className="grid grid-cols-5 gap-0">
      {steps.map((step, i) => {
        const done = i < at;
        const current = i === at && !finished;
        const Icon = ICONS[step];
        return (
          <li key={step} className="relative flex flex-col items-center gap-1.5 text-center" aria-current={current ? "step" : undefined}>
            {i > 0 && <span aria-hidden="true" className={cn("absolute top-[18px] right-1/2 h-0.5 w-full -translate-y-1/2", i <= at ? "bg-primary" : "bg-line")} />}
            <span
              className={cn(
                "relative z-10 flex size-9 items-center justify-center rounded-full",
                done ? "bg-primary text-white" : current ? "bg-primary text-white ring-4 ring-primary/20 motion-safe:animate-pulse" : "bg-surface text-muted ring-1 ring-line",
              )}
            >
              {done ? <Check className="size-4" strokeWidth={3} aria-hidden="true" /> : <Icon className="size-[18px]" aria-hidden="true" />}
            </span>
            <span className={cn("text-[12px] leading-tight md:text-[13px]", current ? "font-bold text-ink" : done ? "text-ink" : "text-muted")}>
              {t(step === "onTheWay" ? (pickup ? "readyToCollect" : "onTheWay") : step === "done" ? (pickup ? "collected" : "delivered") : step)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
