import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Heart, Minus, Plus, ShoppingBasket } from "lucide-react";
import { type Product, discountPct, imagesFor } from "@/services/catalog";
import { useCart } from "@/hooks/useCart";
import { useWishlist } from "@/hooks/useWishlist";
import { loc } from "@/utils/localized";

export default function ProductCard({ p }: { p: Product }) {
  const { t, i18n } = useTranslation("customer");
  const nav = useNavigate();
  const { lines, add, setQty } = useCart();
  const { ids, toggle } = useWishlist();
  const [vid, setVid] = useState(p.product_variants[0].id);
  const v = p.product_variants.find((x) => x.id === vid)!;
  const line = lines.find((l) => l.variantId === v.id);
  const liked = ids.includes(p.id);
  const lang = i18n.language;
  const first = imagesFor(p, v.id)[0];
  const img = first?.thumb_url ?? first?.url;
  const pct = discountPct(v.mrp, v.selling_price);

  const addToCart = () =>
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
      image: img,
    });

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5 transition hover:shadow-md">
      <div className="relative bg-gray-50">
        <Link to={`/products/${p.id}`}>
          {img ? (
            <img
              src={img}
              alt=""
              loading="lazy"
              className="aspect-square w-full object-cover transition group-hover:scale-105"
            />
          ) : (
            <div className="flex aspect-square w-full items-center justify-center bg-green-50">
              <ShoppingBasket size={40} className="text-green-300" />
            </div>
          )}
        </Link>
        {pct > 0 && (
          <span className="absolute left-2 top-2 rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
            {t("pctOff", { pct })}
          </span>
        )}
        <button
          aria-label="wishlist"
          onClick={() => {
            if (!toggle(p.id)) nav("/login");
          }}
          className="absolute right-2 top-2 rounded-full bg-white/95 p-2 shadow"
        >
          <Heart
            size={17}
            className={liked ? "fill-red-500 text-red-500" : "text-gray-500"}
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3">
        <Link
          to={`/products/${p.id}`}
          className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug"
        >
          {loc(lang, p.name, p.name_gu)}
        </Link>
        {p.product_variants.length > 1 ? (
          <select
            value={vid}
            onChange={(e) => setVid(e.target.value)}
            className="rounded-xl border-0 bg-gray-100 px-2 py-1.5 text-sm"
          >
            {p.product_variants.map((x) => (
              <option key={x.id} value={x.id}>
                {loc(lang, x.label, x.label_gu)}
              </option>
            ))}
          </select>
        ) : (
          <p className="rounded-xl bg-gray-100 px-2 py-1.5 text-sm text-gray-600">
            {loc(lang, v.label, v.label_gu)}
          </p>
        )}

        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
          <div className="leading-tight">
            <span className="text-lg font-extrabold text-green-800">
              ₹{v.selling_price}
            </span>
            {pct > 0 && (
              <span className="block text-xs text-gray-400 line-through">
                ₹{v.mrp}
              </span>
            )}
          </div>
          {line ? (
            <div className="flex items-center rounded-xl bg-green-600 text-white">
              <button
                className="p-2"
                onClick={() => setQty(v.id, line.qty - 1)}
                aria-label="minus"
              >
                <Minus size={16} />
              </button>
              <span className="min-w-[1.25rem] text-center text-sm font-semibold">
                {line.qty}
              </span>
              <button
                className="p-2"
                onClick={() => setQty(v.id, line.qty + 1)}
                aria-label="plus"
              >
                <Plus size={16} />
              </button>
            </div>
          ) : (
            <button
              onClick={addToCart}
              className="flex items-center gap-1 rounded-xl border-2 border-green-600 px-3 py-1.5 text-sm font-bold text-green-700 hover:bg-green-50"
            >
              <Plus size={15} />
              {t("add")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
