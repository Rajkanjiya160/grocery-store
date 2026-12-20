import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { PRODUCT_SELECT, prep } from "@/services/catalog";
import { loc } from "@/utils/localized";
import type { Picked } from "@/services/orderEdit";

export default function VariantPicker({
  onPick,
  onClose,
}: {
  onPick: (p: Picked) => void;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation("orders");
  const lang = i18n.language;
  const [q, setQ] = useState("");
  const s = q.replace(/[,()%]/g, " ").trim();
  const { data = [] } = useQuery({
    queryKey: ["picker", s],
    enabled: s.length >= 2,
    queryFn: async () =>
      prep(
        (
          await supabase
            .from("products")
            .select(PRODUCT_SELECT)
            .eq("is_active", true)
            .or(`name.ilike.%${s}%,name_gu.ilike.%${s}%`)
            .limit(8)
        ).data ?? [],
      ),
  });
  return (
    <div className="space-y-2 rounded-xl border bg-gray-50 p-3">
      <div className="flex gap-2">
        <input
          autoFocus
          className="flex-1 rounded-lg border px-3 py-2 text-sm"
          placeholder={t("searchProduct")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button type="button" onClick={onClose} className="text-sm underline">
          {t("back")}
        </button>
      </div>
      {data.map((p) => (
        <div key={p.id} className="text-sm">
          <p className="font-medium">{loc(lang, p.name, p.name_gu)}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            {p.product_variants.map((v) => (
              <button
                key={v.id}
                type="button"
                className="rounded-full border bg-white px-3 py-1"
                onClick={() =>
                  onPick({
                    variantId: v.id,
                    name: p.name,
                    nameGu: p.name_gu,
                    label: v.label,
                    labelGu: v.label_gu,
                    unit: v.unit,
                    price: v.selling_price,
                  })
                }
              >
                {loc(lang, v.label, v.label_gu)} · ₹{v.selling_price}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
