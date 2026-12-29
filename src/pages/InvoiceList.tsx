import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { ListSkeleton } from "@/components/Skeleton";

export default function InvoiceList({ admin }: { admin?: boolean }) {
  const { t, i18n } = useTranslation("billing");
  const locale = i18n.language === "gu" ? "gu-IN" : "en-IN";
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [limit, setLimit] = useState(30);
  const base = admin ? "/admin/invoices" : "/invoices";

  const { data = [], isLoading } = useQuery({
    queryKey: ["invoices", admin, q, from, to, limit],
    queryFn: async () => {
      let qy = supabase
        .from("invoices")
        .select(
          "id,invoice_number,issued_at,order_number:data->>order_number,customer:data->customer->>name,total:data->>total",
        )
        .order("issued_at", { ascending: false })
        .limit(limit);
      const s = q.replace(/[,()%]/g, " ").trim();
      if (s)
        qy = qy.or(
          `invoice_number.ilike.%${s}%,data->>order_number.ilike.%${s}%`,
        );
      if (from) qy = qy.gte("issued_at", from);
      if (to) qy = qy.lte("issued_at", `${to}T23:59:59`);
      return ((await qy).data as any[]) ?? [];
    },
  });

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <h1 className="text-xl font-semibold">
        {admin ? t("invoices") : t("myInvoices")}
      </h1>
      {admin && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <input
            className="rounded-lg border px-3 py-2"
            placeholder={t("searchInvoices")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <label>
            {t("dateFrom")}{" "}
            <input
              type="date"
              className="rounded-lg border px-2 py-1"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
          <label>
            {t("dateTo")}{" "}
            <input
              type="date"
              className="rounded-lg border px-2 py-1"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </label>
        </div>
      )}
      {isLoading && <ListSkeleton />}
      {!isLoading && data.length === 0 && (
        <p className="text-gray-500">{t("noInvoices")}</p>
      )}
      <ul className="divide-y rounded-xl border bg-white">
        {data.map((i) => (
          <li key={i.id}>
            <Link
              to={`${base}/${i.id}`}
              className="flex flex-wrap justify-between gap-2 p-3 text-sm"
            >
              <span>
                <b>{i.invoice_number}</b> · {t("orderNo")} {i.order_number}
                {admin && i.customer ? ` · ${i.customer}` : ""}
              </span>
              <span>
                {new Date(i.issued_at).toLocaleDateString(locale)} · ₹
                {Number(i.total).toFixed(2)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {data.length >= limit && (
        <button
          onClick={() => setLimit(limit + 30)}
          className="mx-auto block rounded-full border px-6 py-2"
        >
          {t("loadMore")}
        </button>
      )}
    </div>
  );
}
