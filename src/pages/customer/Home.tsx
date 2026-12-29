import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Clock, Truck, Wallet } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { PRODUCT_SELECT, type Product, prep } from "@/services/catalog";
import { useSettings, useStoreName } from "@/hooks/useSettings";
import { loc } from "@/utils/localized";
import ProductCard from "@/components/ProductCard";
import {
  CategoryRowSkeleton,
  ProductGridSkeleton,
  Skeleton,
} from "@/components/Skeleton";

const hhmm = (v?: string | null) => (v ? v.slice(0, 5) : "");

function Section({
  title,
  items,
  loading,
  viewAll,
}: {
  title: string;
  items: Product[];
  loading: boolean;
  viewAll: string;
}) {
  if (!loading && items.length === 0) return null;
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        {loading ? (
          <Skeleton className="h-6 w-40" />
        ) : (
          <h2 className="text-lg font-bold">{title}</h2>
        )}
        {!loading && (
          <Link to="/products" className="text-sm font-medium text-green-700">
            {viewAll} →
          </Link>
        )}
      </div>
      {loading ? (
        <ProductGridSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {items.map((p) => (
            <ProductCard key={p.id} p={p} />
          ))}
        </div>
      )}
    </section>
  );
}

export default function Home() {
  const { t, i18n } = useTranslation("customer");
  const lang = i18n.language;
  const storeName = useStoreName();
  const { store } = useSettings();

  const { data: cats = [], isLoading: catsLoading } = useQuery({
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
  const { data: featured = [], isLoading: featLoading } = useQuery({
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
  const { data: fresh = [], isLoading: freshLoading } = useQuery({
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

  const info = [
    { icon: Truck, text: t("infoDelivery") },
    { icon: Wallet, text: t("infoPay") },
    ...(store?.opening_time && store?.closing_time
      ? [
          {
            icon: Clock,
            text: t("infoHours", {
              from: hhmm(store.opening_time),
              to: hhmm(store.closing_time),
            }),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-7">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-green-700 via-green-600 to-lime-500 p-6 text-white md:p-10">
        <div className="absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/10" />
        <div className="absolute -bottom-12 right-20 h-32 w-32 rounded-full bg-white/10" />
        <div className="relative max-w-lg">
          {storeName ? (
            <h1 className="text-2xl font-extrabold leading-tight md:text-4xl">
              {storeName}
            </h1>
          ) : (
            <Skeleton className="h-9 w-64 bg-white/30" />
          )}
          <p className="mt-2 text-green-50 md:text-lg">{t("tagline")}</p>
          <Link
            to="/products"
            className="mt-5 inline-block rounded-full bg-white px-6 py-2.5 font-semibold text-green-800 shadow"
          >
            {t("shopNow")}
          </Link>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {info.map(({ icon: Icon, text }) => (
          <div
            key={text}
            className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700">
              <Icon size={20} />
            </span>
            <span className="text-sm font-medium">{text}</span>
          </div>
        ))}
      </section>

      {(catsLoading || cats.length > 0) && (
        <section className="space-y-3">
          {catsLoading ? (
            <Skeleton className="h-6 w-44" />
          ) : (
            <h2 className="text-lg font-bold">{t("shopByCategory")}</h2>
          )}
          {catsLoading ? (
            <CategoryRowSkeleton />
          ) : (
            <div className="no-scrollbar flex gap-4 overflow-x-auto pb-1">
              {cats.map((c: any) => {
                const name = loc(lang, c.name, c.name_gu);
                return (
                  <Link
                    key={c.id}
                    to={`/categories/${c.id}`}
                    className="flex w-20 shrink-0 flex-col items-center gap-2 text-center"
                  >
                    {c.image_url ? (
                      <img
                        src={c.image_url}
                        alt=""
                        className="h-16 w-16 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-xl font-bold text-green-800">
                        {Array.from(name)[0]}
                      </span>
                    )}
                    <span className="line-clamp-2 text-xs font-medium">
                      {name}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      )}

      <Section
        title={t("featured")}
        items={featured}
        loading={featLoading}
        viewAll={t("viewAll")}
      />
      <Section
        title={t("newArrivals")}
        items={fresh}
        loading={freshLoading}
        viewAll={t("viewAll")}
      />
    </div>
  );
}
