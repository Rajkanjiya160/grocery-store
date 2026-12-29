import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { statusColor } from "@/services/orders";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";
import AssignDelivery from "@/components/AssignDelivery";
import { ListSkeleton } from "@/components/Skeleton";

export default function Deliveries() {
  const { t } = useTranslation("billing");
  useRealtimeRefresh("orders", [["deliveries"]]);
  const { data = [], isLoading } = useQuery({
    queryKey: ["deliveries"],
    queryFn: async () =>
      ((
        await supabase
          .from("orders")
          .select(
            "id,order_number,status,customer_name,addr_text,total,created_at",
          )
          .eq("fulfilment", "DELIVERY")
          .in("status", ["ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY"])
          .order("created_at")
      ).data as any[]) ?? [],
  });
  return (
    <div className="max-w-3xl space-y-3">
      <h1 className="text-xl font-semibold">{t("deliveriesTitle")}</h1>
      {isLoading && <ListSkeleton />}
      {!isLoading && data.length === 0 && (
        <p className="text-gray-500">{t("noDeliveries")}</p>
      )}
      {data.map((o) => (
        <div key={o.id} className="space-y-2 rounded-2xl border bg-white p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <b>
              {o.order_number} · {o.customer_name}
            </b>
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${statusColor(o.status)}`}
            >
              {t(`orders:status.${o.status}`)}
            </span>
          </div>
          <p className="text-sm text-gray-600">
            {o.addr_text} · ₹{Number(o.total).toFixed(2)}
          </p>
          <AssignDelivery orderId={o.id} status={o.status} />
          <Link to={`/admin/orders/${o.id}`} className="text-sm underline">
            {t("openOrder")}
          </Link>
        </div>
      ))}
    </div>
  );
}
