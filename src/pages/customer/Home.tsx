import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { PRODUCT_SELECT, prep } from "@/services/catalog";
import { loc } from "@/utils/localized";
import { useStoreName } from "@/hooks/useSettings";
import ProductCard from "@/components/ProductCard";

export default function Home() {
  const storeName = useStoreName();
  const { t, i18n } = useTranslation("customer");
  const { data: cats = [] } = useQuery({
    queryKey: ["shop-cats"],
    queryFn: async () =>
      (
        await supabase
          .from("categories")
          .select("id,name,name_gu,image_url")
          .eq("is_active", true)
          .order("sort_order")
      ).data ?? [],
  });
  const { data: featured = [] } = useQuery({
    queryKey: ["shop-featured"],
    queryFn: async () =>
      prep(
        (
          await supabase
            .from("products")
            .select(PRODUCT_SELECT)
            .eq("is_active", true)
            .eq("is_featured", true)
            .limit(8)
        ).data ?? [],
      ),
  });
  const { data: fresh = [] } = useQuery({
    queryKey: ["shop-new"],
    queryFn: async () =>
      prep(
        (
          await supabase
            .from("products")
            .select(PRODUCT_SELECT)
            .eq("is_active", true)
            .order("created_at", { ascending: false })
            .limit(8)
        ).data ?? [],
      ),
  });

  const Section = ({ title, items }: { title: string; items: typeof fresh }) =>
    items.length === 0 ? null : (
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <Link to="/products" className="text-sm text-green-700 underline">
            {t("viewAll")}
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {items.map((p) => (
            <ProductCard key={p.id} p={p} />
          ))}
        </div>
      </section>
    );

  return (
    <div className="space-y-8">
      <div className="rounded-3xl bg-gradient-to-r from-green-600 to-green-500 p-6 text-white md:p-10">
        <h1 className="text-2xl font-bold md:text-4xl">{storeName}</h1>
        <p className="mt-2 text-green-50">{t("tagline")}</p>
      </div>
      {cats.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">{t("shopByCategory")}</h2>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {cats.map((c: any) => (
              <Link
                key={c.id}
                to={`/categories/${c.id}`}
                className="shrink-0 rounded-full border bg-white px-4 py-2 text-sm shadow-sm hover:bg-green-50"
              >
                {loc(i18n.language, c.name, c.name_gu)}
              </Link>
            ))}
          </div>
        </section>
      )}
      <Section title={t("featured")} items={featured} />
      <Section title={t("newArrivals")} items={fresh} />
    </div>
  );
}
