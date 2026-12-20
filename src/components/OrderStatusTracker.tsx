import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";

const FLOW = {
  DELIVERY: [
    "PENDING",
    "ACCEPTED",
    "PREPARING",
    "OUT_FOR_DELIVERY",
    "COMPLETED",
  ],
  PICKUP: ["PENDING", "ACCEPTED", "PREPARING", "READY_FOR_PICKUP", "COMPLETED"],
} as const;

export default function OrderStatusTracker({
  status,
  fulfilment,
  accepted,
}: {
  status: string;
  fulfilment: "DELIVERY" | "PICKUP";
  accepted: boolean;
}) {
  const { t } = useTranslation("orders");
  const steps: readonly string[] = FLOW[fulfilment];
  if (status === "CANCELLED") return null;
  const done = status === "COMPLETED";
  const idx =
    status === "WAITING_FOR_CUSTOMER"
      ? accepted
        ? 1
        : 0
      : steps.indexOf(status);
  return (
    <ol className="flex">
      {steps.map((s, i) => {
        const past = done || i < idx;
        return (
          <li key={s} className="flex-1 text-center">
            <div
              className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-xs ${
                past
                  ? "bg-green-600 text-white"
                  : i === idx
                    ? "bg-green-100 text-green-800 ring-2 ring-green-600"
                    : "bg-gray-200 text-gray-500"
              }`}
            >
              {past ? <Check size={14} /> : i + 1}
            </div>
            <p
              className={`mt-1 text-[11px] leading-tight ${i === idx ? "font-semibold" : "text-gray-500"}`}
            >
              {t(`step.${s}`)}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
