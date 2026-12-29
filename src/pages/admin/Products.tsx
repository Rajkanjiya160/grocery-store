import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { loc } from "@/utils/localized";
import { ListSkeleton } from "@/components/Skeleton";
import OptimizePhotosButton from "@/components/OptimizePhotosButton";

export default function Products() {
  const { t, i18n } = useTranslation("admin");
  const [q, setQ] = useState("");
  const { data = [], isLoading } = useQuery({
    queryKey: ["products"],
    queryFn: async () =>
      ((
        await supabase
          .from("products")
          .select(
            "id,name,name_gu,is_active,categories(name,name_gu),product_variants(selling_price),product_images(url,thumb_url,sort_order)",
          )
          .order("created_at", { ascending: false })
      ).data as any[]) ?? [],
  });
  const list = data.filter((p) =>
    (p.name + (p.name_gu ?? "")).toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">{t("products")}</h1>
        <Link
          to="/admin/products/new"
          className="rounded-lg bg-green-600 px-4 py-2 text-white"
        >
          {t("addNew")}
        </Link>
        <OptimizePhotosButton />
      </div>
      <input
        className="w-full max-w-sm rounded-lg border px-3 py-2"
        placeholder={t("search")}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {isLoading && <ListSkeleton />}
      {!isLoading && list.length === 0 && <p>{t("noItems")}</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((p) => {
          const first = [...(p.product_images ?? [])].sort(
            (a: any, b: any) => a.sort_order - b.sort_order,
          )[0];
          const img = first?.thumb_url ?? first?.url;
          const prices = (p.product_variants ?? []).map((v: any) =>
            Number(v.selling_price),
          );
          return (
            <Link
              key={p.id}
              to={`/admin/products/${p.id}`}
              className="flex gap-3 rounded-lg border p-3"
            >
              {img ? (
                <img src={img} className="h-16 w-16 rounded object-cover" />
              ) : (
                <div className="h-16 w-16 rounded bg-gray-100" />
              )}
              <div className={p.is_active ? "" : "opacity-50"}>
                <p className="font-medium">
                  {loc(i18n.language, p.name, p.name_gu)}
                </p>
                <p className="text-sm text-gray-600">
                  {loc(
                    i18n.language,
                    p.categories?.name,
                    p.categories?.name_gu,
                  )}
                </p>
                {prices.length > 0 && (
                  <p className="text-sm">
                    ₹{Math.min(...prices)}
                    {prices.length > 1 && "+"}
                  </p>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
