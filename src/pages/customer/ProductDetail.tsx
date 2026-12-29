import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Heart } from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  PRODUCT_SELECT,
  discountPct,
  imagesFor,
  prep,
} from "@/services/catalog";
import { useCart } from "@/hooks/useCart";
import { useWishlist } from "@/hooks/useWishlist";
import { loc } from "@/utils/localized";
import { ProductPageSkeleton } from "@/components/Skeleton";
import SmartImage from "@/components/SmartImage";

export default function ProductDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { t, i18n } = useTranslation("customer");
  const { lines, add, setQty } = useCart();
  const { ids, toggle } = useWishlist();
  const [vid, setVid] = useState("");
  const [imgIdx, setImgIdx] = useState(0);
  const lang = i18n.language;

  const { data: p, isLoading } = useQuery({
    queryKey: ["shop-product", id],
    queryFn: async () =>
      prep(
        [
          (
            await supabase
              .from("products")
              .select(PRODUCT_SELECT)
              .eq("id", id!)
              .eq("is_active", true)
              .maybeSingle()
          ).data,
        ].filter(Boolean),
      )[0] ?? null,
  });

  if (isLoading) return <ProductPageSkeleton />;
  if (!p)
    return (
      <p>
        {t("notFound")}{" "}
        <Link to="/products" className="underline">
          {t("back")}
        </Link>
      </p>
    );

  const v = p.product_variants.find(
    (x) => x.id === (vid || p.product_variants[0].id),
  )!;
  const line = lines.find((l) => l.variantId === v.id);
  const imgs = imagesFor(p, v.id); // photos of the selected size
  const cur = imgs[Math.min(imgIdx, imgs.length - 1)];
  const img = cur?.url;
  const pct = discountPct(v.mrp, v.selling_price);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="space-y-2">
        {img ? (
          <SmartImage
            key={img}
            src={img}
            thumb={cur.thumb_url}
            className="aspect-square w-full rounded-2xl"
          />
        ) : (
          <div className="aspect-square rounded-2xl bg-green-50" />
        )}
        {imgs.length > 1 && (
          <div className="flex gap-2 overflow-x-auto">
            {imgs.map((i, n) => (
              <img
                key={n}
                src={i.thumb_url ?? i.url}
                onClick={() => setImgIdx(n)}
                className={`h-16 w-16 cursor-pointer rounded-lg object-cover ${n === imgIdx ? "ring-2 ring-green-600" : ""}`}
              />
            ))}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <p className="text-sm text-gray-500">
          {p.categories && loc(lang, p.categories.name, p.categories.name_gu)}
        </p>
        <h1 className="text-2xl font-bold">{loc(lang, p.name, p.name_gu)}</h1>

        <div>
          <div className="flex flex-wrap items-baseline gap-3">
            <p className="text-3xl font-semibold text-green-800">
              ₹{v.selling_price}
            </p>
            {pct > 0 && (
              <>
                <span className="text-lg text-gray-400 line-through">
                  ₹{v.mrp}
                </span>
                <span className="rounded-full bg-red-600 px-2 py-0.5 text-sm font-bold text-white">
                  {t("pctOff", { pct })}
                </span>
              </>
            )}
          </div>
          {pct > 0 && (
            <p className="text-sm font-medium text-green-700">
              {t("youSave", { amt: (v.mrp! - v.selling_price).toFixed(0) })}
            </p>
          )}
        </div>

        <div>
          <p className="mb-1 text-sm font-medium">{t("size")}</p>
          <div className="flex flex-wrap gap-2">
            {p.product_variants.map((x) => (
              <button
                key={x.id}
                onClick={() => {
                  setVid(x.id);
                  setImgIdx(0);
                }}
                className={`rounded-full border px-4 py-1.5 text-sm ${x.id === v.id ? "border-green-600 bg-green-600 text-white" : "bg-white"}`}
              >
                {loc(lang, x.label, x.label_gu)} · ₹{x.selling_price}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {line ? (
            <div className="flex items-center gap-4 rounded-full bg-green-600 px-2 py-1 text-white">
              <button
                className="px-3 text-xl"
                onClick={() => setQty(v.id, line.qty - 1)}
              >
                −
              </button>
              <span>{line.qty}</span>
              <button
                className="px-3 text-xl"
                onClick={() => setQty(v.id, line.qty + 1)}
              >
                +
              </button>
            </div>
          ) : (
            <button
              onClick={() =>
                add({
                  variantId: v.id,
                  productId: p.id,
                  name: p.name,
                  nameGu: p.name_gu,
                  label: v.label,
                  labelGu: v.label_gu,
                  unit: v.unit,
                  price: v.selling_price,
                  mrp: v.mrp ?? undefined,
                  image: imgs[0]?.thumb_url ?? imgs[0]?.url,
                })
              }
              className="rounded-full bg-green-600 px-8 py-2.5 font-medium text-white"
            >
              {t("add")}
            </button>
          )}
          <button
            onClick={() => {
              if (!toggle(p.id)) nav("/login");
            }}
            className="rounded-full border p-2.5"
          >
            <Heart
              size={20}
              className={ids.includes(p.id) ? "fill-red-500 text-red-500" : ""}
            />
          </button>
        </div>

        {(p.description || p.description_gu) && (
          <p className="whitespace-pre-line text-gray-700">
            {loc(lang, p.description, p.description_gu)}
          </p>
        )}
      </div>
    </div>
  );
}
