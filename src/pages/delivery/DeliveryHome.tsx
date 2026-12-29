import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { MapPin, PackageCheck, Truck } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { one, statusColor } from "@/services/orders";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";
import { ListSkeleton } from "@/components/Skeleton";

export default function DeliveryHome() {
  const { t } = useTranslation("billing");
  const { session } = useAuth();
  const uid = session!.user.id;
  const [tab, setTab] = useState<"active" | "done">("active");
  useRealtimeRefresh("orders", [["my-deliveries"]]);
  useRealtimeRefresh("delivery_assignments", [["my-deliveries"]]);

  const { data = [], isLoading } = useQuery({
    queryKey: ["my-deliveries", tab, uid],
    queryFn: async () => {
      let qy = supabase
        .from("orders")
        .select(
          "id,order_number,status,addr_recipient,addr_text,total,created_at,payments(method,status),delivery_assignments!inner(delivery_user_id)",
        )
        .eq("delivery_assignments.delivery_user_id", uid);
      qy =
        tab === "active"
          ? qy
              .in("status", ["ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY"])
              .order("created_at")
          : qy
              .eq("status", "COMPLETED")
              .order("completed_at", { ascending: false })
              .limit(20);
      return ((await qy).data as any[]) ?? [];
    },
  });

  const seg = (on: boolean) =>
    `flex-1 rounded-xl py-2 text-sm font-medium ${on ? "bg-white text-green-700 shadow" : "text-gray-600"}`;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t("myDeliveries")}</h1>

      <div className="flex rounded-2xl bg-gray-200 p-1">
        <button
          className={seg(tab === "active")}
          onClick={() => setTab("active")}
        >
          {t("tabActive")}
        </button>
        <button className={seg(tab === "done")} onClick={() => setTab("done")}>
          {t("tabDone")}
        </button>
      </div>

      {isLoading && <ListSkeleton />}
      {!isLoading && data.length === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-2xl bg-white py-12 text-gray-500 shadow-sm ring-1 ring-black/5">
          {tab === "active" ? <Truck size={36} /> : <PackageCheck size={36} />}
          <p>{t("noAssigned")}</p>
        </div>
      )}

      {data.map((o) => {
        const p = one<any>(o.payments);
        return (
          <Link
            key={o.id}
            to={`/delivery/orders/${o.id}`}
            className="block space-y-2 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 transition hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <b className="text-lg">{o.order_number}</b>
              <span
                className={`rounded-full px-3 py-1 text-xs font-medium ${statusColor(o.status)}`}
              >
                {t(`orders:status.${o.status}`)}
              </span>
            </div>
            <p className="font-semibold">{o.addr_recipient}</p>
            <p className="flex items-start gap-2 text-sm text-gray-600">
              <MapPin size={16} className="mt-0.5 shrink-0" />
              {o.addr_text}
            </p>
            <div className="flex items-center justify-between border-t pt-2">
              <span className="text-xl font-extrabold text-green-800">
                ₹{Number(o.total).toFixed(2)}
              </span>
              {p && (
                <span className="rounded-full bg-gray-100 px-3 py-1 text-xs">
                  {t(`orders:payMethod.${p.method}`)} ·{" "}
                  {t(`orders:payStatus.${p.status}`)}
                </span>
              )}
            </div>
          </Link>
        );
      })}
    </div>
  );
}
