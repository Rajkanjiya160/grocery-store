import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { one, statusColor } from "@/services/orders";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";
import { ListSkeleton } from "@/components/Skeleton";

export default function Orders() {
  const { t, i18n } = useTranslation("orders");
  const locale = i18n.language === "gu" ? "gu-IN" : "en-IN";
  useRealtimeRefresh("orders", [["my-orders"]]);
  const { data = [], isLoading } = useQuery({
    queryKey: ["my-orders"],
    queryFn: async () =>
      ((
        await supabase
          .from("orders")
          .select(
            "id,order_number,status,fulfilment,total,created_at,payments(status)",
          )
          .order("created_at", { ascending: false })
          .limit(50)
      ).data as any[]) ?? [],
  });

  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <h1 className="text-xl font-semibold">{t("orders")}</h1>
      {isLoading && <ListSkeleton />}
      {!isLoading && data.length === 0 && (
        <div className="py-12 text-center">
          <p className="mb-3 text-gray-600">{t("noOrders")}</p>
          <Link to="/products" className="underline">
            {t("startShopping")}
          </Link>
        </div>
      )}
      {data.map((o) => (
        <Link
          key={o.id}
          to={`/orders/${o.id}`}
          className="block rounded-2xl border bg-white p-3"
        >
          <div className="flex items-center justify-between">
            <b>{o.order_number}</b>
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${statusColor(o.status)}`}
            >
              {t(`status.${o.status}`)}
            </span>
          </div>
          <p className="text-sm text-gray-600">
            {new Date(o.created_at).toLocaleString(locale)} ·{" "}
            {t(`fulfil.${o.fulfilment}`)}
          </p>
          <p className="text-sm">
            ₹{Number(o.total).toFixed(2)} ·{" "}
            {t(`payStatus.${one<any>(o.payments)?.status ?? "PENDING"}`)}
          </p>
        </Link>
      ))}
    </div>
  );
}
