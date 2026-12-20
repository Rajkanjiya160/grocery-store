import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { PRODUCT_SELECT, prep } from "@/services/catalog";
import { loc } from "@/utils/localized";
import ProductCard from "@/components/ProductCard";

export default function Products() {
  const { t, i18n } = useTranslation("customer");
  const { id: cat } = useParams();
  const [sp] = useSearchParams();
  const q = (sp.get("q") ?? "").replace(/[,()%]/g, " ").trim();
  const [sort, setSort] = useState("new");
  const [limit, setLimit] = useState(24);

  const { data: cats = [] } = useQuery({
    queryKey: ["shop-cats"],
    queryFn: async () =>
      (
        await supabase
          .from("categories")
          .select("id,name,name_gu")
          .eq("is_active", true)
          .order("sort_order")
      ).data ?? [],
  });

  const { data = [], isLoading } = useQuery({
    queryKey: ["shop-products", cat, q, limit],
    queryFn: async () => {
      let qy = supabase
        .from("products")
        .select(PRODUCT_SELECT)
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(limit);
      if (cat) qy = qy.eq("category_id", cat);
      if (q) qy = qy.or(`name.ilike.%${q}%,name_gu.ilike.%${q}%`);
      return prep((await qy).data ?? []);
    },
  });

  const lang = i18n.language;
  const list = [...data].sort((a, b) =>
    sort === "low"
      ? a.product_variants[0].selling_price -
        b.product_variants[0].selling_price
      : sort === "high"
        ? b.product_variants[0].selling_price -
          a.product_variants[0].selling_price
        : sort === "name"
          ? loc(lang, a.name, a.name_gu).localeCompare(
              loc(lang, b.name, b.name_gu),
            )
          : 0,
  );

  const chip = (on: boolean) =>
    `shrink-0 rounded-full border px-4 py-1.5 text-sm ${on ? "bg-green-600 text-white" : "bg-white"}`;
  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto pb-1">
        <Link to="/products" className={chip(!cat)}>
          {t("all")}
        </Link>
        {cats.map((c: any) => (
          <Link
            key={c.id}
            to={`/categories/${c.id}`}
            className={chip(cat === c.id)}
          >
            {loc(lang, c.name, c.name_gu)}
          </Link>
        ))}
      </div>
      <div className="flex items-center justify-between text-sm">
        <span>{q && `"${q}"`}</span>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="rounded-lg border bg-white px-2 py-1"
        >
          <option value="new">{t("sortNew")}</option>
          <option value="low">{t("sortPriceLow")}</option>
          <option value="high">{t("sortPriceHigh")}</option>
          <option value="name">{t("sortName")}</option>
        </select>
      </div>
      {isLoading && <p>...</p>}
      {!isLoading && list.length === 0 && (
        <p className="py-10 text-center text-gray-500">{t("noProducts")}</p>
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {list.map((p) => (
          <ProductCard key={p.id} p={p} />
        ))}
      </div>
      {data.length >= limit && (
        <button
          onClick={() => setLimit(limit + 24)}
          className="mx-auto block rounded-full border bg-white px-6 py-2"
        >
          {t("loadMore")}
        </button>
      )}
    </div>
  );
}
