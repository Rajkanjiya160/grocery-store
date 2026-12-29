import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { one, statusColor } from "@/services/orders";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";
import { ListSkeleton } from "@/components/Skeleton";

const TABS = [
  "ACTIVE",
  "REQUESTS",
  "PENDING",
  "ACCEPTED",
  "WAITING_FOR_CUSTOMER",
  "PREPARING",
  "READY_FOR_PICKUP",
  "OUT_FOR_DELIVERY",
  "COMPLETED",
  "CANCELLED",
  "ALL",
];

export default function AdminOrders() {
  const { t, i18n } = useTranslation("orders");
  const locale = i18n.language === "gu" ? "gu-IN" : "en-IN";
  const [tab, setTab] = useState("ACTIVE");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(30);
  useRealtimeRefresh("orders", [["admin-orders"]]);
  useRealtimeRefresh("order_modification_requests", [["pending-requests"]]);

  const { data = [], isLoading } = useQuery({
    queryKey: ["admin-orders", tab, q, limit],
    enabled: tab !== "REQUESTS",
    queryFn: async () => {
      let qy = supabase
        .from("orders")
        .select(
          "id,order_number,status,fulfilment,total,created_at,customer_name,customer_phone,payments(status,method)",
        )
        .order("created_at", { ascending: false })
        .limit(limit);
      if (tab === "ACTIVE")
        qy = qy.not("status", "in", "(COMPLETED,CANCELLED)");
      else if (tab !== "ALL") qy = qy.eq("status", tab);
      const s = q.replace(/[,()%]/g, " ").trim();
      if (s) qy = qy.or(`order_number.ilike.%${s}%,customer_name.ilike.%${s}%`);
      return ((await qy).data as any[]) ?? [];
    },
  });

  const { data: reqs = [] } = useQuery({
    queryKey: ["pending-requests"],
    enabled: tab === "REQUESTS",
    queryFn: async () =>
      ((
        await supabase
          .from("order_modification_requests")
          .select(
            "id,kind,created_at,order_id,orders(order_number,customer_name)",
          )
          .eq("status", "PENDING")
          .order("created_at")
      ).data as any[]) ?? [],
  });

  const label = (s: string) =>
    s === "ACTIVE"
      ? t("active")
      : s === "ALL"
        ? t("all")
        : s === "REQUESTS"
          ? t("requestsTab")
          : t(`status.${s}`);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">{t("adminOrders")}</h1>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((s) => (
          <button
            key={s}
            onClick={() => setTab(s)}
            className={`shrink-0 rounded-full border px-3 py-1 text-sm ${tab === s ? "bg-green-600 text-white" : "bg-white"}`}
          >
            {label(s)}
          </button>
        ))}
      </div>

      {tab === "REQUESTS" && (
        <div className="space-y-2">
          {reqs.length === 0 && (
            <p className="text-gray-500">{t("noOrders")}</p>
          )}
          {reqs.map((r) => {
            const od = Array.isArray(r.orders) ? r.orders[0] : r.orders;
            return (
              <Link
                key={r.id}
                to={`/admin/orders/${r.order_id}`}
                className="block rounded-xl border border-yellow-300 bg-yellow-50 p-3 text-sm"
              >
                <b>{od?.order_number}</b> · {od?.customer_name} ·{" "}
                {r.kind === "CANCEL" ? t("reqCancel") : t("reqEdit")}
                <span className="block text-gray-600">
                  {new Date(r.created_at).toLocaleString(locale)}
                </span>
              </Link>
            );
          })}
        </div>
      )}

      {tab !== "REQUESTS" && (
        <>
          <input
            className="w-full max-w-sm rounded-lg border px-3 py-2"
            placeholder={t("searchOrders")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          {isLoading && <ListSkeleton />}
          {!isLoading && data.length === 0 && (
            <p className="text-gray-500">{t("noOrders")}</p>
          )}
          <div className="grid gap-3 md:grid-cols-2">
            {data.map((o) => {
              const p = one<any>(o.payments);
              return (
                <Link
                  key={o.id}
                  to={`/admin/orders/${o.id}`}
                  className="block rounded-xl border bg-white p-3"
                >
                  <div className="flex items-center justify-between">
                    <b>{o.order_number}</b>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${statusColor(o.status)}`}
                    >
                      {t(`status.${o.status}`)}
                    </span>
                  </div>
                  <p className="text-sm">
                    {o.customer_name} · {o.customer_phone}
                  </p>
                  <p className="text-sm text-gray-600">
                    {new Date(o.created_at).toLocaleString(locale)} ·{" "}
                    {t(`fulfil.${o.fulfilment}`)}
                  </p>
                  <p className="text-sm">
                    ₹{Number(o.total).toFixed(2)} ·{" "}
                    {p &&
                      `${t(`payMethod.${p.method}`)} · ${t(`payStatus.${p.status}`)}`}
                  </p>
                </Link>
              );
            })}
          </div>
          {data.length >= limit && (
            <button
              onClick={() => setLimit(limit + 30)}
              className="mx-auto block rounded-full border px-6 py-2"
            >
              {t("loadMore")}
            </button>
          )}
        </>
      )}
    </div>
  );
}
