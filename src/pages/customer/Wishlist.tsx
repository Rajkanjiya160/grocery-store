import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { PRODUCT_SELECT, prep } from "@/services/catalog";
import ProductCard from "@/components/ProductCard";
import { ProductGridSkeleton } from "@/components/Skeleton";

export default function Wishlist() {
  const { t } = useTranslation("customer");
  const { data = [], isLoading } = useQuery({
    queryKey: ["wishlist"],
    queryFn: async () => {
      const rows =
        (
          await supabase
            .from("wishlist_items")
            .select(`products(${PRODUCT_SELECT})`)
            .order("created_at", { ascending: false })
        ).data ?? [];
      return prep(
        rows
          .map((r: any) => r.products)
          .filter((p: any) => p && p.is_active !== false),
      );
    },
  });
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">{t("wishlist")}</h1>
      {isLoading && <ProductGridSkeleton />}
      {!isLoading && data.length === 0 && (
        <div className="py-12 text-center">
          <p className="mb-3 text-gray-600">{t("emptyWishlist")}</p>
          <Link to="/products" className="underline">
            {t("startShopping")}
          </Link>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {data.map((p) => (
          <ProductCard key={p.id} p={p} />
        ))}
      </div>
    </div>
  );
}
