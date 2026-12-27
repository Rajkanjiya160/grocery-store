import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Trash2 } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { loc } from "@/utils/localized";

export default function Cart() {
  const { t, i18n } = useTranslation("customer");
  const { lines, setQty, remove, clear, subtotal } = useCart();
  const lang = i18n.language;

  if (lines.length === 0)
    return (
      <div className="py-16 text-center">
        <p className="mb-4 text-gray-600">{t("emptyCart")}</p>
        <Link
          to="/products"
          className="rounded-full bg-green-600 px-6 py-2.5 text-white"
        >
          {t("startShopping")}
        </Link>
      </div>
    );

  const saved = lines.reduce(
    (s, l) => s + (l.mrp && l.mrp > l.price ? (l.mrp - l.price) * l.qty : 0),
    0,
  );

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">{t("cart")}</h1>
        <button
          onClick={() => {
            if (confirm(t("deleteConfirm"))) clear();
          }}
          className="text-sm text-red-600 underline"
        >
          {t("clearCart")}
        </button>
      </div>
      <ul className="space-y-3">
        {lines.map((l) => (
          <li
            key={l.variantId}
            className="flex gap-3 rounded-2xl border bg-white p-3"
          >
            {l.image ? (
              <img
                src={l.image}
                className="h-16 w-16 rounded-lg object-cover"
              />
            ) : (
              <div className="h-16 w-16 rounded-lg bg-green-50" />
            )}
            <div className="flex-1">
              <p className="font-medium">{loc(lang, l.name, l.nameGu)}</p>
              <p className="text-sm text-gray-500">
                {loc(lang, l.label, l.labelGu)} · ₹{l.price}{" "}
                {l.mrp && l.mrp > l.price && (
                  <span className="ml-1 text-gray-400 line-through">
                    ₹{l.mrp}
                  </span>
                )}
              </p>
              <div className="mt-2 flex items-center gap-3">
                <div className="flex items-center gap-3 rounded-full border px-2">
                  <button
                    className="px-1"
                    onClick={() => setQty(l.variantId, l.qty - 1)}
                  >
                    −
                  </button>
                  <span>{l.qty}</span>
                  <button
                    className="px-1"
                    onClick={() => setQty(l.variantId, l.qty + 1)}
                  >
                    +
                  </button>
                </div>
                <button
                  onClick={() => remove(l.variantId)}
                  className="text-red-600"
                  aria-label={t("remove")}
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
            <p className="font-semibold">₹{(l.qty * l.price).toFixed(2)}</p>
          </li>
        ))}
      </ul>
      <div className="rounded-2xl border bg-white p-4">
        <div className="flex justify-between text-lg font-semibold">
          <span>{t("subtotal")}</span>
          <span>₹{subtotal.toFixed(2)}</span>
        </div>
        <p className="mt-1 text-sm text-gray-500">{t("cartNote")}</p>
        {saved > 0 && (
          <p className="mt-1 text-sm font-medium text-green-700">
            {t("youSave", { amt: saved.toFixed(0) })}
          </p>
        )}
        <Link
          to="/checkout"
          className="mt-3 block rounded-full bg-green-600 py-2.5 text-center font-medium text-white"
        >
          {t("checkout")}
        </Link>
      </div>
    </div>
  );
}
