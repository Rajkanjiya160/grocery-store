import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";

export default function Purchases() {
  const { t } = useTranslation("admin");
  const { data = [] } = useQuery({
    queryKey: ["purchases"],
    queryFn: async () =>
      ((
        await supabase
          .from("purchase_orders")
          .select("id,purchase_date,status,total,suppliers(name)")
          .order("purchase_date", { ascending: false })
      ).data as any[]) ?? [],
  });
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">{t("purchases")}</h1>
        <Link
          to="/admin/purchases/new"
          className="rounded-lg bg-green-600 px-4 py-2 text-white"
        >
          {t("addNew")}
        </Link>
      </div>
      {data.length === 0 && <p>{t("noItems")}</p>}
      <ul className="divide-y rounded-lg border">
        {data.map((p) => (
          <li key={p.id}>
            <Link
              to={`/admin/purchases/${p.id}`}
              className="flex flex-wrap justify-between gap-2 p-3"
            >
              <span>
                {p.purchase_date} · {p.suppliers?.name}
              </span>
              <span>
                ₹{Number(p.total)} ·{" "}
                {p.status === "DRAFT" ? t("draft") : p.status}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
