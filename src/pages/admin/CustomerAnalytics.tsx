import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { money, rpc } from "@/services/analytics";
import { initRange } from "@/utils/dates";
import RangePicker from "@/components/RangePicker";
import StatCard from "@/components/StatCard";
import { ListSkeleton } from "@/components/Skeleton";

type Row = {
  user_id: string;
  full_name: string;
  phone: string | null;
  total_orders: number;
  completed: number;
  cancelled: number;
  spending: number;
  avg_value: number;
  last_order_at: string | null;
};
const DAY = 86400000;

export default function CustomerAnalytics() {
  const { t, i18n } = useTranslation("analytics");
  const nav = useNavigate();
  const locale = i18n.language === "gu" ? "gu-IN" : "en-IN";
  const [range, setRange] = useState(initRange("30d"));
  const [sort, setSort] = useState<"orders" | "spending" | "recent" | "avg">(
    "orders",
  );
  const [q, setQ] = useState("");
  const [stale, setStale] = useState(false);
  const args = { p_from: range.from, p_to: range.to };

  const sum = useQuery({
    queryKey: ["cust-summary", range],
    queryFn: () => rpc<any>("customer_summary", args),
  });
  const rank = useQuery({
    queryKey: ["cust-rank", range],
    queryFn: () => rpc<Row[]>("customer_ranking", args),
  });

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    let r = (rank.data ?? [])
      .map((x) => ({
        ...x,
        spending: Number(x.spending),
        avg_value: Number(x.avg_value),
      }))
      .filter(
        (x) =>
          !s ||
          x.full_name.toLowerCase().includes(s) ||
          (x.phone ?? "").includes(s),
      );
    if (stale)
      r = r.filter(
        (x) =>
          !x.last_order_at ||
          Date.now() - new Date(x.last_order_at).getTime() > 30 * DAY,
      );
    const last = (x: Row) =>
      x.last_order_at ? new Date(x.last_order_at).getTime() : 0;
    return [...r].sort((a, b) =>
      sort === "spending"
        ? b.spending - a.spending
        : sort === "recent"
          ? last(b) - last(a)
          : sort === "avg"
            ? b.avg_value - a.avg_value
            : b.total_orders - a.total_orders || b.spending - a.spending,
    );
  }, [rank.data, sort, q, stale]);

  const d = sum.data;
  const avgOrders =
    d && d.active_customers > 0
      ? (d.orders_placed / d.active_customers).toFixed(1)
      : "0";
  const aov =
    d && d.completed_orders > 0
      ? money(d.revenue / d.completed_orders)
      : money(0);
  const sel = "rounded-lg border bg-white px-3 py-2 text-sm";

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">{t("customerAnalytics")}</h1>
      <RangePicker value={range} onChange={setRange} />
      {(sum.isError || rank.isError) && (
        <p className="text-sm text-red-600">{t("err")}</p>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label={t("totalRegistered")}
          value={d?.total_customers ?? "-"}
        />
        <StatCard
          label={t("activeCustomers")}
          value={d?.active_customers ?? "-"}
        />
        <StatCard label={t("newCust")} value={d?.new_customers ?? "-"} />
        <StatCard
          label={t("repeatCustomers")}
          value={d?.repeat_customers ?? "-"}
        />
        <StatCard label={t("avgOrdersPer")} value={avgOrders} />
        <StatCard label={t("avgOrderValue")} value={aov} />
        <StatCard label={t("ordersPlaced")} value={d?.orders_placed ?? "-"} />
        <StatCard
          label={t("cancelledNote")}
          value={d?.cancelled_orders ?? "-"}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          className={sel}
          placeholder={t("searchCustomer")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select
          className={sel}
          value={sort}
          onChange={(e) => setSort(e.target.value as any)}
        >
          <option value="orders">{t("sortOrders")}</option>
          <option value="spending">{t("sortSpending")}</option>
          <option value="recent">{t("sortRecent")}</option>
          <option value="avg">{t("sortAvg")}</option>
        </select>
        <label className="text-sm">
          <input
            type="checkbox"
            checked={stale}
            onChange={(e) => setStale(e.target.checked)}
          />{" "}
          {t("notRecent")}
        </label>
      </div>

      {rank.isLoading && <ListSkeleton />}
      {!rank.isLoading && rows.length === 0 && (
        <p className="text-gray-500">{t("noData")}</p>
      )}
      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b text-left">
              <th className="p-2">#</th>
              <th className="p-2">{t("name")}</th>
              <th className="p-2">{t("mobile")}</th>
              <th className="p-2 text-right">{t("totalOrders")}</th>
              <th className="p-2 text-right">{t("completedOrders")}</th>
              <th className="p-2 text-right">{t("cancelledOrders")}</th>
              <th className="p-2 text-right">{t("spending")}</th>
              <th className="p-2 text-right">{t("avgOrderValue")}</th>
              <th className="p-2">{t("lastOrder")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c, i) => (
              <tr
                key={c.user_id}
                onClick={() => nav(`/admin/customers/${c.user_id}`)}
                className="cursor-pointer border-b hover:bg-green-50"
              >
                <td className="p-2">{i + 1}</td>
                <td className="p-2 font-medium">{c.full_name}</td>
                <td className="p-2">{c.phone}</td>
                <td className="p-2 text-right">{c.total_orders}</td>
                <td className="p-2 text-right">{c.completed}</td>
                <td className="p-2 text-right">{c.cancelled}</td>
                <td className="p-2 text-right">{money(c.spending)}</td>
                <td className="p-2 text-right">{money(c.avg_value)}</td>
                <td className="p-2">
                  {c.last_order_at
                    ? new Date(c.last_order_at).toLocaleDateString(locale)
                    : t("never")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
