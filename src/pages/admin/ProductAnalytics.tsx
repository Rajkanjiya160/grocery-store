import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { money, rpc } from "@/services/analytics";
import { initRange } from "@/utils/dates";
import { loc } from "@/utils/localized";
import RangePicker from "@/components/RangePicker";
import StatCard from "@/components/StatCard";
import { ListSkeleton } from "@/components/Skeleton";

type Tab = "qty" | "revenue" | "profit" | "least" | "declining" | "categories";

export default function ProductAnalytics() {
  const { t, i18n } = useTranslation("analytics");
  const lang = i18n.language;
  const locale = lang === "gu" ? "gu-IN" : "en-IN";
  const [range, setRange] = useState(initRange("30d"));
  const [tab, setTab] = useState<Tab>("qty");
  const [sel, setSel] = useState<any | null>(null);
  const args = { p_from: range.from, p_to: range.to };

  const prods = useQuery({
    queryKey: ["pa-prods", range],
    queryFn: () => rpc<any[]>("top_products", args),
  });
  const cats = useQuery({
    queryKey: ["pa-cats", range],
    queryFn: () => rpc<any[]>("top_categories", args),
  });
  const cust = useQuery({
    queryKey: ["cust-summary", range],
    queryFn: () => rpc<any>("customer_summary", args),
  });
  const monthly = useQuery({
    queryKey: ["pa-monthly", sel?.variant_id],
    enabled: !!sel,
    queryFn: () =>
      rpc<any[]>("product_monthly", {
        p_variant: sel.variant_id,
        p_months: 12,
      }),
  });

  const rows = useMemo(() => {
    const base = (prods.data ?? []).map((p) => ({
      ...p,
      qty: Number(p.qty),
      prev: Number(p.prev_qty),
      orders: Number(p.orders),
      revenue: Number(p.revenue),
      profit: Number(p.profit),
      avg: Number(p.avg_price),
    }));
    switch (tab) {
      case "qty":
        return base.filter((p) => p.qty > 0).sort((a, b) => b.qty - a.qty);
      case "revenue":
        return base
          .filter((p) => p.qty > 0)
          .sort((a, b) => b.revenue - a.revenue);
      case "profit":
        return base
          .filter((p) => p.qty > 0)
          .sort((a, b) => b.profit - a.profit);
      case "least":
        return [...base].sort((a, b) => a.qty - b.qty || a.revenue - b.revenue);
      case "declining":
        return base
          .filter((p) => p.prev > 0 && p.qty < p.prev)
          .sort(
            (a, b) => (a.qty - a.prev) / a.prev - (b.qty - b.prev) / b.prev,
          );
      default:
        return [];
    }
  }, [prods.data, tab]);

  const totalRev = (prods.data ?? []).reduce(
    (s, p) => s + Number(p.revenue),
    0,
  );
  const totalProfit = (prods.data ?? []).reduce(
    (s, p) => s + Number(p.profit),
    0,
  );
  const sold = (prods.data ?? []).filter((p) => Number(p.qty) > 0).length;
  const tabs: [Tab, string][] = [
    ["qty", "tabQty"],
    ["revenue", "tabRevenue"],
    ["profit", "tabProfit"],
    ["least", "tabLeast"],
    ["declining", "tabDeclining"],
    ["categories", "tabCategories"],
  ];
  const chip = (on: boolean) =>
    `rounded-full border px-3 py-1 text-sm ${on ? "bg-green-600 text-white" : "bg-white"}`;
  const th = "p-2 text-right";
  const pname = (p: any) =>
    `${loc(lang, p.product_name, p.product_name_gu)} (${loc(lang, p.label, p.label_gu)})`;
  const pct = (p: any) =>
    p.prev > 0 ? `${(((p.qty - p.prev) / p.prev) * 100).toFixed(0)}%` : "-";
  const mdata = (monthly.data ?? []).map((m) => ({
    label: new Date(`${m.month_start}T00:00:00`).toLocaleDateString(locale, {
      month: "short",
      year: "2-digit",
    }),
    qty: Number(m.qty),
  }));

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">{t("productAnalytics")}</h1>
      <RangePicker
        value={range}
        onChange={(r) => {
          setRange(r);
          setSel(null);
        }}
        allowMonth
      />
      {prods.isError && <p className="text-sm text-red-600">{t("err")}</p>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={t("revenue")} value={money(totalRev)} />
        <StatCard label={t("profit")} value={money(totalProfit)} />
        <StatCard label={t("qtySold")} value={sold} hint={t("product")} />
        <StatCard
          label={t("cancelledNote")}
          value={cust.data?.cancelled_orders ?? "-"}
        />
      </div>
      <p className="text-xs text-gray-500">
        {t("qtyNote")} {t("profitNote")}
      </p>

      <div className="flex flex-wrap gap-2">
        {tabs.map(([k, l]) => (
          <button key={k} className={chip(tab === k)} onClick={() => setTab(k)}>
            {t(l)}
          </button>
        ))}
      </div>
      {prods.isLoading && <ListSkeleton />}

      {tab === "categories" ? (
        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="p-2">{t("category")}</th>
                <th className={th}>{t("ordersContaining")}</th>
                <th className={th}>{t("revenue")}</th>
                <th className={th}>{t("profit")}</th>
              </tr>
            </thead>
            <tbody>
              {(cats.data ?? []).map((c, i) => (
                <tr key={i} className="border-b">
                  <td className="p-2">
                    {c.category
                      ? loc(lang, c.category, c.category_gu)
                      : t("uncategorised")}
                  </td>
                  <td className={th}>{c.orders}</td>
                  <td className={th}>{money(c.revenue)}</td>
                  <td className={th}>{money(c.profit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {(cats.data ?? []).length === 0 && (
            <p className="p-3 text-sm text-gray-500">{t("noData")}</p>
          )}
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-500">{t("clickRow")}</p>
          <div className="overflow-x-auto rounded-xl border bg-white">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="p-2">#</th>
                  <th className="p-2">{t("product")}</th>
                  <th className="p-2">{t("category")}</th>
                  <th className={th}>{t("qtySold")}</th>
                  <th className={th}>{t("ordersContaining")}</th>
                  <th className={th}>{t("revenue")}</th>
                  <th className={th}>{t("profit")}</th>
                  <th className={th}>{t("avgPrice")}</th>
                  <th className={th}>{t("change")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 200).map((p, i) => (
                  <tr
                    key={p.variant_id}
                    onClick={() => setSel(p)}
                    className={`cursor-pointer border-b hover:bg-green-50 ${sel?.variant_id === p.variant_id ? "bg-green-50" : ""}`}
                  >
                    <td className="p-2">{i + 1}</td>
                    <td className="p-2 font-medium">{pname(p)}</td>
                    <td className="p-2">
                      {p.category
                        ? loc(lang, p.category, p.category_gu)
                        : t("uncategorised")}
                    </td>
                    <td className={th}>
                      {p.qty} {p.unit}
                    </td>
                    <td className={th}>{p.orders}</td>
                    <td className={th}>{money(p.revenue)}</td>
                    <td className={th}>{money(p.profit)}</td>
                    <td className={th}>{money(p.avg)}</td>
                    <td className={th}>{pct(p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!prods.isLoading && rows.length === 0 && (
              <p className="p-3 text-sm text-gray-500">{t("noData")}</p>
            )}
          </div>
        </>
      )}

      {sel && (
        <section className="rounded-2xl border bg-white p-4">
          <h2 className="mb-2 font-medium">
            {t("monthlyDemand")}: {pname(sel)}
          </h2>
          <div style={{ height: 240 }}>
            <ResponsiveContainer>
              <BarChart data={mdata}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" fontSize={11} />
                <YAxis allowDecimals={false} fontSize={11} />
                <Tooltip />
                <Bar dataKey="qty" name={t("qtySold")} fill="#16a34a" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}
    </div>
  );
}
