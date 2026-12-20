import { type ReactNode, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";
import { money, rpc } from "@/services/analytics";
import { one, statusColor } from "@/services/orders";
import { addDays, ymd } from "@/utils/dates";
import { loc } from "@/utils/localized";
import StatCard from "@/components/StatCard";

const Box = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="rounded-2xl border bg-white p-4">
    <h2 className="mb-2 font-medium">{title}</h2>
    <div style={{ height: 240 }}>{children}</div>
  </section>
);
const Panel = ({
  title,
  to,
  link,
  children,
}: {
  title: string;
  to?: string;
  link?: string;
  children: ReactNode;
}) => (
  <section className="rounded-2xl border bg-white p-4">
    <div className="mb-2 flex items-center justify-between">
      <h2 className="font-medium">{title}</h2>
      {to && (
        <Link to={to} className="text-sm underline">
          {link}
        </Link>
      )}
    </div>
    {children}
  </section>
);

export default function Dashboard() {
  const { t, i18n } = useTranslation(["analytics", "orders"]);
  const { roles } = useAuth();
  const lang = i18n.language;
  const locale = lang === "gu" ? "gu-IN" : "en-IN";
  const allowed = roles.includes("OWNER") || roles.includes("ADMIN");
  const [group, setGroup] = useState<"day" | "week" | "month">("day");
  useRealtimeRefresh("orders", [["dash"]]);

  const now = new Date();
  const to = ymd(now);
  const from = ymd(
    addDays(now, group === "day" ? -29 : group === "week" ? -83 : -364),
  );
  const from30 = ymd(addDays(now, -29));
  const from90 = ymd(addDays(now, -89));
  const on = { enabled: allowed };

  const sum = useQuery({
    queryKey: ["dash", "summary"],
    ...on,
    queryFn: () => rpc<any>("analytics_summary"),
  });
  const { data: series = [] } = useQuery({
    queryKey: ["dash", "series", group],
    ...on,
    queryFn: () =>
      rpc<any[]>("sales_series", { p_from: from, p_to: to, p_group: group }),
  });
  const { data: prods = [] } = useQuery({
    queryKey: ["dash", "prods"],
    ...on,
    queryFn: () => rpc<any[]>("top_products", { p_from: from30, p_to: to }),
  });
  const { data: cats = [] } = useQuery({
    queryKey: ["dash", "cats"],
    ...on,
    queryFn: () => rpc<any[]>("top_categories", { p_from: from30, p_to: to }),
  });
  const { data: growth = [] } = useQuery({
    queryKey: ["dash", "growth"],
    ...on,
    queryFn: () =>
      rpc<any[]>("customer_growth", {
        p_from: ymd(addDays(now, -364)),
        p_to: to,
        p_group: "month",
      }),
  });
  const { data: custs = [] } = useQuery({
    queryKey: ["dash", "custs"],
    ...on,
    queryFn: () => rpc<any[]>("customer_ranking", { p_from: from90, p_to: to }),
  });
  const { data: recent = [] } = useQuery({
    queryKey: ["dash", "recent"],
    ...on,
    queryFn: async () =>
      ((
        await supabase
          .from("orders")
          .select("id,order_number,status,total,customer_name,created_at")
          .order("created_at", { ascending: false })
          .limit(8)
      ).data as any[]) ?? [],
  });
  const { data: low = [] } = useQuery({
    queryKey: ["dash", "low"],
    ...on,
    queryFn: async () => {
      const rows =
        ((
          await supabase
            .from("inventory")
            .select(
              "variant_id,quantity,min_stock,product_variants(label,label_gu,is_active,products(name,name_gu))",
            )
        ).data as any[]) ?? [];
      return rows
        .filter((r) => {
          const v = one<any>(r.product_variants);
          return v?.is_active && Number(r.quantity) <= Number(r.min_stock);
        })
        .slice(0, 8);
    },
  });
  const { data: acts = [] } = useQuery({
    queryKey: ["dash", "acts"],
    ...on,
    queryFn: async () =>
      ((
        await supabase
          .from("order_change_history")
          .select("id,action,created_at,order_id,orders(order_number)")
          .order("created_at", { ascending: false })
          .limit(10)
      ).data as any[]) ?? [],
  });

  if (!allowed) return <Navigate to="/admin/inventory" replace />;

  const lab = (p: string) =>
    new Date(`${p}T00:00:00`).toLocaleDateString(
      locale,
      group === "month"
        ? { month: "short", year: "2-digit" }
        : { day: "numeric", month: "short" },
    );
  const chart = series.map((r) => ({
    ...r,
    label: lab(r.period),
    revenue: Number(r.revenue),
    profit: Number(r.profit),
  }));
  const sold = prods.filter((p) => Number(p.qty) > 0);
  const pname = (p: any) =>
    `${loc(lang, p.product_name, p.product_name_gu)} (${loc(lang, p.label, p.label_gu)})`;
  const byRevenue = [...sold]
    .sort((a, b) => Number(b.revenue) - Number(a.revenue))
    .slice(0, 5)
    .map((p) => ({ name: pname(p), revenue: Number(p.revenue) }));
  const popular = [...sold]
    .sort((a, b) => Number(b.qty) - Number(a.qty))
    .slice(0, 5);
  const catData = cats.map((c) => ({
    name: c.category
      ? loc(lang, c.category, c.category_gu)
      : t("uncategorised"),
    revenue: Number(c.revenue),
  }));
  const growthData = growth.map((g) => ({
    label: new Date(`${g.period}T00:00:00`).toLocaleDateString(locale, {
      month: "short",
      year: "2-digit",
    }),
    n: Number(g.new_customers),
  }));
  const frequent = [...custs]
    .filter((c) => c.total_orders > 0)
    .sort((a, b) => b.total_orders - a.total_orders || b.spending - a.spending)
    .slice(0, 5);
  const s = sum.data;
  const chip = (on: boolean) =>
    `rounded-full border px-3 py-1 text-sm ${on ? "bg-green-600 text-white" : "bg-white"}`;
  const empty = <p className="text-sm text-gray-500">{t("noData")}</p>;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">{t("dashboard")}</h1>
      {sum.isError && <p className="text-sm text-red-600">{t("err")}</p>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label={t("todayOrders")} value={s?.today_orders ?? "-"} />
        <StatCard label={t("pending")} value={s?.pending ?? "-"} />
        <StatCard label={t("preparing")} value={s?.preparing ?? "-"} />
        <StatCard
          label={t("completedToday")}
          value={s?.completed_today ?? "-"}
        />
        <StatCard label={t("lowStock")} value={s?.low_stock ?? "-"} />
        <StatCard
          label={t("todaySales")}
          value={s ? money(s.today_sales) : "-"}
        />
        <StatCard
          label={t("monthSales")}
          value={s ? money(s.month_sales) : "-"}
        />
        <StatCard label={t("customers")} value={s?.customers ?? "-"} />
        <StatCard
          label={t("repeatCustomers")}
          value={s?.repeat_customers ?? "-"}
        />
      </div>

      <div className="flex gap-2">
        {(["day", "week", "month"] as const).map((g) => (
          <button
            key={g}
            className={chip(group === g)}
            onClick={() => setGroup(g)}
          >
            {t(g === "day" ? "daily" : g === "week" ? "weekly" : "monthly")}
          </button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Box title={t("salesChart")}>
          <ResponsiveContainer>
            <LineChart data={chart}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" fontSize={11} />
              <YAxis fontSize={11} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="revenue"
                name={t("revenue")}
                stroke="#16a34a"
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="profit"
                name={t("profit")}
                stroke="#2563eb"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </Box>
        <Box title={t("ordersChart")}>
          <ResponsiveContainer>
            <BarChart data={chart}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" fontSize={11} />
              <YAxis allowDecimals={false} fontSize={11} />
              <Tooltip />
              <Legend />
              <Bar dataKey="placed" name={t("placed")} fill="#93c5fd" />
              <Bar dataKey="completed" name={t("completed")} fill="#16a34a" />
              <Bar dataKey="cancelled" name={t("cancelled")} fill="#ef4444" />
            </BarChart>
          </ResponsiveContainer>
        </Box>
        <Box title={t("productPerf")}>
          {byRevenue.length === 0 ? (
            empty
          ) : (
            <ResponsiveContainer>
              <BarChart data={byRevenue} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" fontSize={11} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={120}
                  fontSize={10}
                />
                <Tooltip />
                <Bar dataKey="revenue" name={t("revenue")} fill="#16a34a" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Box>
        <Box title={t("categoryPerf")}>
          {catData.length === 0 ? (
            empty
          ) : (
            <ResponsiveContainer>
              <BarChart data={catData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" fontSize={10} />
                <YAxis fontSize={11} />
                <Tooltip />
                <Bar dataKey="revenue" name={t("revenue")} fill="#f59e0b" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Box>
        <Box title={t("customerGrowth")}>
          <ResponsiveContainer>
            <BarChart data={growthData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" fontSize={11} />
              <YAxis allowDecimals={false} fontSize={11} />
              <Tooltip />
              <Bar dataKey="n" name={t("newCustomers")} fill="#8b5cf6" />
            </BarChart>
          </ResponsiveContainer>
        </Box>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={t("recentOrders")} to="/admin/orders" link={t("viewAll")}>
          {recent.length === 0 ? (
            empty
          ) : (
            <ul className="divide-y text-sm">
              {recent.map((o) => (
                <li key={o.id}>
                  <Link
                    to={`/admin/orders/${o.id}`}
                    className="flex flex-wrap items-center justify-between gap-2 py-2"
                  >
                    <span>
                      <b>{o.order_number}</b> · {o.customer_name}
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
          )}
        </Panel>
        <Panel
          title={t("popularProducts")}
          to="/admin/product-analytics"
          link={t("viewAll")}
        >
          {popular.length === 0 ? (
            empty
          ) : (
            <ul className="divide-y text-sm">
              {popular.map((p) => (
                <li
                  key={p.variant_id}
                  className="flex justify-between gap-2 py-2"
                >
                  <span>{pname(p)}</span>
                  <span>
                    {Number(p.qty)} {p.unit} · {money(p.revenue)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel
          title={t("frequentCustomers")}
          to="/admin/customer-analytics"
          link={t("viewAll")}
        >
          {frequent.length === 0 ? (
            empty
          ) : (
            <ul className="divide-y text-sm">
              {frequent.map((c) => (
                <li key={c.user_id}>
                  <Link
                    to={`/admin/customers/${c.user_id}`}
                    className="flex justify-between gap-2 py-2"
                  >
                    <span>{c.full_name}</span>
                    <span>
                      {c.total_orders} · {money(c.spending)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel
          title={t("lowStockTable")}
          to="/admin/inventory"
          link={t("viewAll")}
        >
          {low.length === 0 ? (
            empty
          ) : (
            <ul className="divide-y text-sm">
              {low.map((r) => {
                const v = one<any>(r.product_variants);
                const p = one<any>(v?.products);
                return (
                  <li
                    key={r.variant_id}
                    className="flex justify-between gap-2 py-2"
                  >
                    <span>
                      {loc(lang, p?.name, p?.name_gu)} (
                      {loc(lang, v?.label, v?.label_gu)})
                    </span>
                    <span className="text-red-600">
                      {Number(r.quantity)} / {t("minShort")}{" "}
                      {Number(r.min_stock)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
        <Panel title={t("recentActivity")}>
          {acts.length === 0 ? (
            empty
          ) : (
            <ul className="divide-y text-sm">
              {acts.map((a) => {
                const od = one<any>(a.orders);
                return (
                  <li key={a.id} className="flex justify-between gap-2 py-2">
                    <span>
                      {t(`act.${a.action}`, { defaultValue: a.action })}
                    </span>
                    <span className="text-gray-600">
                      {od && (
                        <Link
                          to={`/admin/orders/${a.order_id}`}
                          className="underline"
                        >
                          {od.order_number}
                        </Link>
                      )}{" "}
                      · {new Date(a.created_at).toLocaleString(locale)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
