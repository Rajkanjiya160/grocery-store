import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Heart, Minus, Plus } from "lucide-react";
import { type Product } from "@/services/catalog";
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
  const img = p.product_images[0]?.url;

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
      image: img,
    });

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
      <div className="relative">
        <Link to={`/products/${p.id}`}>
          {img ? (
            <img
              src={img}
              alt=""
              loading="lazy"
              className="aspect-square w-full object-cover"
            />
          ) : (
            <div className="aspect-square w-full bg-green-50" />
          )}
        </Link>
        <button
          aria-label="wishlist"
          onClick={async () => {
            if (!(await toggle(p.id))) nav("/login");
          }}
          className="absolute right-2 top-2 rounded-full bg-white/90 p-2 shadow"
        >
          <Heart
            size={18}
            className={liked ? "fill-red-500 text-red-500" : "text-gray-500"}
          />
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <Link
          to={`/products/${p.id}`}
          className="line-clamp-2 min-h-[2.5rem] text-sm font-medium"
        >
          {loc(lang, p.name, p.name_gu)}
        </Link>
        {p.product_variants.length > 1 ? (
          <select
            value={vid}
            onChange={(e) => setVid(e.target.value)}
            className="rounded-lg border border-gray-200 px-2 py-1 text-sm"
          >
            {p.product_variants.map((x) => (
              <option key={x.id} value={x.id}>
                {loc(lang, x.label, x.label_gu)}
              </option>
            ))}
          </select>
        ) : (
          <p className="text-sm text-gray-500">
            {loc(lang, v.label, v.label_gu)}
          </p>
        )}
        <div className="mt-auto flex items-center justify-between">
          <span className="text-lg font-semibold text-green-800">
            ₹{v.selling_price}
          </span>
          {line ? (
            <div className="flex items-center gap-2 rounded-full bg-green-600 px-1 text-white">
              <button
                className="p-1.5"
                onClick={() => setQty(v.id, line.qty - 1)}
              >
                <Minus size={16} />
              </button>
              <span className="min-w-[1.25rem] text-center text-sm">
                {line.qty}
              </span>
              <button
                className="p-1.5"
                onClick={() => setQty(v.id, line.qty + 1)}
              >
                <Plus size={16} />
              </button>
            </div>
          ) : (
            <button
              onClick={addToCart}
              className="rounded-full bg-green-600 px-4 py-1.5 text-sm font-medium text-white"
            >
              {t("add")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
