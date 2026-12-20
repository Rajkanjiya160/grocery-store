import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { one, statusColor } from "@/services/orders";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";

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

  const chip = (on: boolean) =>
    `rounded-full border px-4 py-1.5 text-sm ${on ? "bg-green-600 text-white" : "bg-white"}`;
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">{t("myDeliveries")}</h1>
      <div className="flex gap-2">
        <button
          className={chip(tab === "active")}
          onClick={() => setTab("active")}
        >
          {t("tabActive")}
        </button>
        <button className={chip(tab === "done")} onClick={() => setTab("done")}>
          {t("tabDone")}
        </button>
      </div>
      {isLoading && <p>...</p>}
      {!isLoading && data.length === 0 && (
        <p className="text-gray-500">{t("noAssigned")}</p>
      )}
      {data.map((o) => {
        const p = one<any>(o.payments);
        return (
          <Link
            key={o.id}
            to={`/delivery/orders/${o.id}`}
            className="block rounded-2xl border bg-white p-3"
          >
            <div className="flex items-center justify-between">
              <b>{o.order_number}</b>
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${statusColor(o.status)}`}
              >
                {t(`orders:status.${o.status}`)}
              </span>
            </div>
            <p className="text-sm">{o.addr_recipient}</p>
            <p className="text-sm text-gray-600">{o.addr_text}</p>
            <p className="text-sm">
              ₹{Number(o.total).toFixed(2)} ·{" "}
              {p &&
                `${t(`orders:payMethod.${p.method}`)} · ${t(`orders:payStatus.${p.status}`)}`}
            </p>
          </Link>
        );
      })}
    </div>
  );
}
