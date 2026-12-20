import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { money, rpc } from "@/services/analytics";
import { one } from "@/services/orders";
import { downloadCsv } from "@/utils/csv";
import { addDays, initRange, ymd } from "@/utils/dates";
import { loc } from "@/utils/localized";
import RangePicker from "@/components/RangePicker";

type Tab = "sales" | "inventory" | "expiry";
const th = "p-2 text-right";

export default function Reports() {
  const { t, i18n } = useTranslation("analytics");
  const lang = i18n.language;
  const locale = lang === "gu" ? "gu-IN" : "en-IN";
  const [tab, setTab] = useState<Tab>("sales");
  const [range, setRange] = useState(initRange("30d"));
  const [group, setGroup] = useState<"day" | "week" | "month">("day");

  const sales = useQuery({
    queryKey: ["rep-sales", range, group],
    enabled: tab === "sales",
    queryFn: () =>
      rpc<any[]>("sales_series", {
        p_from: range.from,
        p_to: range.to,
        p_group: group,
      }),
  });
  const stock = useQuery({
    queryKey: ["rep-stock"],
    enabled: tab === "inventory",
    queryFn: async () =>
      ((
        await supabase
          .from("inventory")
          .select(
            "variant_id,quantity,purchase_price,product_variants(label,label_gu,unit,selling_price,products(name,name_gu))",
          )
      ).data as any[]) ?? [],
  });
  const batches = useQuery({
    queryKey: ["rep-expiry"],
    enabled: tab === "expiry",
    queryFn: async () =>
      ((
        await supabase
          .from("inventory_batches")
          .select(
            "id,batch_no,expiry_date,quantity,product_variants(label,label_gu,products(name,name_gu))",
          )
          .not("expiry_date", "is", null)
          .lte("expiry_date", ymd(addDays(new Date(), 60)))
          .order("expiry_date")
      ).data as any[]) ?? [],
  });

  const sRows = (sales.data ?? []).map((r) => ({
    ...r,
    revenue: Number(r.revenue),
    profit: Number(r.profit),
  }));
  const sTot = sRows.reduce(
    (a, r) => ({
      placed: a.placed + r.placed,
      completed: a.completed + r.completed,
      cancelled: a.cancelled + r.cancelled,
      revenue: a.revenue + r.revenue,
      profit: a.profit + r.profit,
    }),
    { placed: 0, completed: 0, cancelled: 0, revenue: 0, profit: 0 },
  );
  const per = (p: string) =>
    new Date(`${p}T00:00:00`).toLocaleDateString(
      locale,
      group === "month"
        ? { month: "long", year: "numeric" }
        : { day: "numeric", month: "short", year: "numeric" },
    );

  const iRows = useMemo(
    () =>
      (stock.data ?? [])
        .map((r) => {
          const v = one<any>(r.product_variants),
            p = one<any>(v?.products);
          const q = Number(r.quantity),
            cost = Number(r.purchase_price),
            price = Number(v?.selling_price ?? 0);
          return {
            id: r.variant_id,
            name: `${loc(lang, p?.name, p?.name_gu)} (${loc(lang, v?.label, v?.label_gu)})`,
            q,
            unit: v?.unit ?? "",
            cost,
            price,
            costVal: q * cost,
            retailVal: q * price,
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name)),
    [stock.data, lang],
  );
  const iTot = iRows.reduce(
    (a, r) => ({ cost: a.cost + r.costVal, retail: a.retail + r.retailVal }),
    { cost: 0, retail: 0 },
  );

  const exportSales = () =>
    downloadCsv(`sales-${range.from}_${range.to}.csv`, [
      [
        t("period"),
        t("placed"),
        t("completed"),
        t("cancelled"),
        t("revenue"),
        t("profit"),
      ],
      ...sRows.map((r) => [
        r.period,
        r.placed,
        r.completed,
        r.cancelled,
        r.revenue,
        r.profit,
      ]),
      [
        t("totals"),
        sTot.placed,
        sTot.completed,
        sTot.cancelled,
        sTot.revenue,
        sTot.profit,
      ],
    ]);
  const exportStock = () =>
    downloadCsv(`inventory-${ymd(new Date())}.csv`, [
      [
        t("product"),
        t("quantity"),
        t("purchasePrice"),
        t("stockValue"),
        t("sellingPrice"),
        t("retailValue"),
      ],
      ...iRows.map((r) => [
        r.name,
        r.q,
        r.cost,
        r.costVal,
        r.price,
        r.retailVal,
      ]),
      [t("totals"), "", "", iTot.cost, "", iTot.retail],
    ]);

  const chip = (on: boolean) =>
    `rounded-full border px-3 py-1 text-sm ${on ? "bg-green-600 text-white" : "bg-white"}`;
  const box = "overflow-x-auto rounded-xl border bg-white";
  const daysLeft = (d: string) =>
    Math.ceil(
      (new Date(`${d}T00:00:00`).getTime() -
        new Date(ymd(new Date()) + "T00:00:00").getTime()) /
        86400000,
    );

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">{t("reports")}</h1>
      <div className="flex flex-wrap gap-2">
        <button
          className={chip(tab === "sales")}
          onClick={() => setTab("sales")}
        >
          {t("salesProfit")}
        </button>
        <button
          className={chip(tab === "inventory")}
          onClick={() => setTab("inventory")}
        >
          {t("inventoryValue")}
        </button>
        <button
          className={chip(tab === "expiry")}
          onClick={() => setTab("expiry")}
        >
          {t("expiry")}
        </button>
      </div>

      {tab === "sales" && (
        <>
          <RangePicker value={range} onChange={setRange} />
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <label>
              {t("group")}{" "}
              <select
                className="rounded-lg border bg-white px-2 py-1"
                value={group}
                onChange={(e) => setGroup(e.target.value as any)}
              >
                <option value="day">{t("daily")}</option>
                <option value="week">{t("weekly")}</option>
                <option value="month">{t("monthly")}</option>
              </select>
            </label>
            <button
              onClick={exportSales}
              disabled={sRows.length === 0}
              className="rounded-lg border px-4 py-1.5 disabled:opacity-40"
            >
              {t("exportCsv")}
            </button>
          </div>
          <p className="text-xs text-gray-500">{t("salesNote")}</p>
          {sales.isError && <p className="text-sm text-red-600">{t("err")}</p>}
          <div className={box}>
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="p-2">{t("period")}</th>
                  <th className={th}>{t("placed")}</th>
                  <th className={th}>{t("completed")}</th>
                  <th className={th}>{t("cancelled")}</th>
                  <th className={th}>{t("revenue")}</th>
                  <th className={th}>{t("profit")}</th>
                </tr>
              </thead>
              <tbody>
                {sRows.map((r) => (
                  <tr key={r.period} className="border-b">
                    <td className="p-2">{per(r.period)}</td>
                    <td className={th}>{r.placed}</td>
                    <td className={th}>{r.completed}</td>
                    <td className={th}>{r.cancelled}</td>
                    <td className={th}>{money(r.revenue)}</td>
                    <td className={th}>{money(r.profit)}</td>
                  </tr>
                ))}
                <tr className="font-semibold">
                  <td className="p-2">{t("totals")}</td>
                  <td className={th}>{sTot.placed}</td>
                  <td className={th}>{sTot.completed}</td>
                  <td className={th}>{sTot.cancelled}</td>
                  <td className={th}>{money(sTot.revenue)}</td>
                  <td className={th}>{money(sTot.profit)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === "inventory" && (
        <>
          <button
            onClick={exportStock}
            disabled={iRows.length === 0}
            className="rounded-lg border px-4 py-1.5 text-sm disabled:opacity-40"
          >
            {t("exportCsv")}
          </button>
          <div className={box}>
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="p-2">{t("product")}</th>
                  <th className={th}>{t("quantity")}</th>
                  <th className={th}>{t("purchasePrice")}</th>
                  <th className={th}>{t("stockValue")}</th>
                  <th className={th}>{t("sellingPrice")}</th>
                  <th className={th}>{t("retailValue")}</th>
                </tr>
              </thead>
              <tbody>
                {iRows.map((r) => (
                  <tr key={r.id} className="border-b">
                    <td className="p-2">{r.name}</td>
                    <td className={`${th} ${r.q < 0 ? "text-red-600" : ""}`}>
                      {r.q} {r.unit}
                    </td>
                    <td className={th}>{money(r.cost)}</td>
                    <td className={th}>{money(r.costVal)}</td>
                    <td className={th}>{money(r.price)}</td>
                    <td className={th}>{money(r.retailVal)}</td>
                  </tr>
                ))}
                <tr className="font-semibold">
                  <td className="p-2">{t("totals")}</td>
                  <td />
                  <td />
                  <td className={th}>{money(iTot.cost)}</td>
                  <td />
                  <td className={th}>{money(iTot.retail)}</td>
                </tr>
              </tbody>
            </table>
            {stock.isLoading && <p className="p-3">...</p>}
          </div>
        </>
      )}

      {tab === "expiry" && (
        <>
          <p className="text-xs text-gray-500">{t("expiryNote")}</p>
          <div className={box}>
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="p-2">{t("product")}</th>
                  <th className="p-2">{t("batch")}</th>
                  <th className="p-2">{t("expiryDate")}</th>
                  <th className={th}>{t("daysLeft")}</th>
                  <th className={th}>{t("quantity")}</th>
                </tr>
              </thead>
              <tbody>
                {(batches.data ?? []).map((b) => {
                  const v = one<any>(b.product_variants),
                    p = one<any>(v?.products),
                    d = daysLeft(b.expiry_date);
                  return (
                    <tr
                      key={b.id}
                      className={`border-b ${d < 0 ? "bg-red-50" : d <= 14 ? "bg-yellow-50" : ""}`}
                    >
                      <td className="p-2">
                        {loc(lang, p?.name, p?.name_gu)} (
                        {loc(lang, v?.label, v?.label_gu)})
                      </td>
                      <td className="p-2">{b.batch_no ?? "-"}</td>
                      <td className="p-2">
                        {new Date(
                          `${b.expiry_date}T00:00:00`,
                        ).toLocaleDateString(locale)}
                      </td>
                      <td className={th}>{d < 0 ? t("expired") : d}</td>
                      <td className={th}>{Number(b.quantity)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!batches.isLoading && (batches.data ?? []).length === 0 && (
              <p className="p-3 text-sm text-gray-500">{t("noData")}</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
