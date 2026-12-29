import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { money } from "@/services/analytics";
import { statusColor } from "@/services/orders";
import { loc } from "@/utils/localized";
import StatCard from "@/components/StatCard";
import { ListSkeleton } from "@/components/Skeleton";

export default function CustomerDetail() {
  const { id } = useParams();
  const { t, i18n } = useTranslation(["analytics", "orders"]);
  const lang = i18n.language;
  const locale = lang === "gu" ? "gu-IN" : "en-IN";

  const { data: prof } = useQuery({
    queryKey: ["cust-prof", id],
    queryFn: async () =>
      (
        await supabase
          .from("profiles")
          .select("full_name,phone,email,created_at")
          .eq("id", id!)
          .maybeSingle()
      ).data as any,
  });
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["cust-orders", id],
    queryFn: async () =>
      ((
        await supabase
          .from("orders")
          .select("id,order_number,status,total,created_at,fulfilment")
          .eq("user_id", id!)
          .order("created_at", { ascending: false })
          .limit(300)
      ).data as any[]) ?? [],
  });
  const { data: items = [] } = useQuery({
    queryKey: ["cust-items", id],
    queryFn: async () =>
      ((
        await supabase
          .from("order_items")
          .select(
            "variant_id,product_name,product_name_gu,variant_label,variant_label_gu,quantity,line_total,orders!inner(user_id,status)",
          )
          .eq("orders.user_id", id!)
          .eq("orders.status", "COMPLETED")
          .limit(2000)
      ).data as any[]) ?? [],
  });

  const st = useMemo(() => {
    const done = orders.filter((o) => o.status === "COMPLETED");
    const life = done.reduce((s, o) => s + Number(o.total), 0);
    return {
      total: orders.length,
      done: done.length,
      cancelled: orders.filter((o) => o.status === "CANCELLED").length,
      life,
      avg: done.length ? life / done.length : 0,
      last: orders[0]?.created_at as string | undefined,
    };
  }, [orders]);
  const bought = useMemo(() => {
    const m = new Map<string, any>();
    for (const i of items) {
      const x = m.get(i.variant_id) ?? { ...i, quantity: 0, line_total: 0 };
      x.quantity += i.quantity;
      x.line_total += Number(i.line_total);
      m.set(i.variant_id, x);
    }
    return [...m.values()]
      .sort((a, b) => b.line_total - a.line_total)
      .slice(0, 15);
  }, [items]);

  return (
    <div className="max-w-4xl space-y-4">
      <Link to="/admin/customer-analytics" className="text-sm underline">
        ← {t("back")}
      </Link>
      <div>
        <h1 className="text-xl font-semibold">{prof?.full_name}</h1>
        <p className="text-sm text-gray-600">
          {prof?.phone && (
            <a href={`tel:${prof.phone}`} className="underline">
              {prof.phone}
            </a>
          )}
          {prof?.email && ` · ${prof.email}`} · {t("registered")}:{" "}
          {prof && new Date(prof.created_at).toLocaleDateString(locale)}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label={t("lifetime")} value={money(st.life)} />
        <StatCard label={t("totalOrders")} value={st.total} />
        <StatCard label={t("completedOrders")} value={st.done} />
        <StatCard label={t("cancelledOrders")} value={st.cancelled} />
        <StatCard label={t("avgOrderValue")} value={money(st.avg)} />
        <StatCard
          label={t("lastOrder")}
          value={
            st.last ? new Date(st.last).toLocaleDateString(locale) : t("never")
          }
        />
      </div>

      <section className="rounded-2xl border bg-white p-4">
        <h2 className="mb-2 font-medium">{t("purchaseHistory")}</h2>
        {bought.length === 0 ? (
          <p className="text-sm text-gray-500">{t("noData")}</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="p-1">{t("product")}</th>
                <th className="p-1 text-right">{t("qty")}</th>
                <th className="p-1 text-right">{t("spent")}</th>
              </tr>
            </thead>
            <tbody>
              {bought.map((b) => (
                <tr key={b.variant_id} className="border-b">
                  <td className="p-1">
                    {loc(lang, b.product_name, b.product_name_gu)} (
                    {loc(lang, b.variant_label, b.variant_label_gu)})
                  </td>
                  <td className="p-1 text-right">{b.quantity}</td>
                  <td className="p-1 text-right">{money(b.line_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="rounded-2xl border bg-white p-4">
        <h2 className="mb-2 font-medium">{t("orderHistory")}</h2>
        {isLoading && <ListSkeleton />}
        <ul className="divide-y text-sm">
          {orders.map((o) => (
            <li key={o.id}>
              <Link
                to={`/admin/orders/${o.id}`}
                className="flex flex-wrap items-center justify-between gap-2 py-2"
              >
                <span>
                  <b>{o.order_number}</b> ·{" "}
                  {new Date(o.created_at).toLocaleDateString(locale)}
                </span>
                <span className="flex items-center gap-2">
                  {money(o.total)}
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${statusColor(o.status)}`}
                  >
                    {t(`orders:status.${o.status}`)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
