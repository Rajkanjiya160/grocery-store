import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { loc } from "@/utils/localized";
import {
  type AddRow,
  type EditRow,
  type Picked,
  buildChanges,
} from "@/services/orderEdit";
import VariantPicker from "@/components/VariantPicker";
import { uuid } from "@/utils/uuid";

export default function OrderItemsEditor({
  items,
  admin,
  onChange,
}: {
  items: any[];
  admin: boolean;
  onChange: (changes: any[]) => void;
}) {
  const { t, i18n } = useTranslation("orders");
  const lang = i18n.language;
  const maxQ = admin ? 999 : 99;
  const [rows, setRows] = useState<EditRow[]>(() =>
    items.map((i) => ({
      key: i.id,
      orderItemId: i.id,
      name: i.product_name,
      nameGu: i.product_name_gu,
      label: i.variant_label,
      labelGu: i.variant_label_gu,
      origQty: i.quantity,
      origPrice: Number(i.unit_price),
      qty: i.quantity,
      price: Number(i.unit_price),
      removed: false,
    })),
  );
  const [adds, setAdds] = useState<AddRow[]>([]);
  const [picker, setPicker] = useState<string | null>(null); // 'add' or the key of the row being replaced

  useEffect(() => {
    onChange(buildChanges(rows, adds, admin));
  }, [rows, adds]);

  const upd = (k: string, patch: Partial<EditRow>) =>
    setRows(rows.map((r) => (r.key === k ? { ...r, ...patch } : r)));
  const clampQ = (v: string) =>
    Math.min(maxQ, Math.max(1, Math.floor(Number(v)) || 1));
  const pick = (p: Picked) => {
    if (picker === "add")
      setAdds([...adds, { key: uuid(), pick: p, qty: 1, price: p.price }]);
    else if (picker) upd(picker, { repl: p, price: p.price });
    setPicker(null);
  };
  const est =
    rows.filter((r) => !r.removed).reduce((s, r) => s + r.qty * r.price, 0) +
    adds.reduce((s, a) => s + a.qty * a.price, 0);
  const num = "w-20 rounded-lg border px-2 py-1 text-sm";

  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {rows.map((r) => (
          <li
            key={r.key}
            className={`rounded-xl border bg-white p-3 text-sm ${r.removed ? "opacity-50" : ""}`}
          >
            <p className={r.removed ? "line-through" : "font-medium"}>
              {loc(lang, r.name, r.nameGu)} ({loc(lang, r.label, r.labelGu)})
            </p>
            {r.repl && (
              <p className="text-green-700">
                → {t("replacedBy")}: {loc(lang, r.repl.name, r.repl.nameGu)} (
                {loc(lang, r.repl.label, r.repl.labelGu)})
              </p>
            )}
            {!r.removed && (
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <label>
                  {t("quantity")}{" "}
                  <input
                    type="number"
                    min={1}
                    max={maxQ}
                    className={num}
                    value={r.qty}
                    onChange={(e) =>
                      upd(r.key, { qty: clampQ(e.target.value) })
                    }
                  />
                </label>
                {admin ? (
                  <label>
                    {t("price")}{" "}
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      className={num}
                      value={r.price}
                      onChange={(e) =>
                        upd(r.key, {
                          price: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                    />
                  </label>
                ) : (
                  <span>₹{r.price}</span>
                )}
                {r.repl ? (
                  <button
                    type="button"
                    className="underline"
                    onClick={() =>
                      upd(r.key, { repl: undefined, price: r.origPrice })
                    }
                  >
                    {t("cancelReplace")}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="underline"
                    onClick={() => setPicker(r.key)}
                  >
                    {t("replace")}
                  </button>
                )}
              </div>
            )}
            <button
              type="button"
              className="mt-2 text-red-600 underline"
              onClick={() =>
                upd(r.key, { removed: !r.removed, repl: undefined })
              }
            >
              {r.removed ? t("undo") : t("remove")}
            </button>
            {picker === r.key && (
              <div className="mt-2">
                <VariantPicker onPick={pick} onClose={() => setPicker(null)} />
              </div>
            )}
          </li>
        ))}
        {adds.map((a) => (
          <li
            key={a.key}
            className="rounded-xl border border-green-300 bg-green-50 p-3 text-sm"
          >
            <p className="font-medium">
              + {loc(lang, a.pick.name, a.pick.nameGu)} (
              {loc(lang, a.pick.label, a.pick.labelGu)})
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <label>
                {t("quantity")}{" "}
                <input
                  type="number"
                  min={1}
                  max={maxQ}
                  className={num}
                  value={a.qty}
                  onChange={(e) =>
                    setAdds(
                      adds.map((x) =>
                        x.key === a.key
                          ? { ...x, qty: clampQ(e.target.value) }
                          : x,
                      ),
                    )
                  }
                />
              </label>
              {admin ? (
                <label>
                  {t("price")}{" "}
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    className={num}
                    value={a.price}
                    onChange={(e) =>
                      setAdds(
                        adds.map((x) =>
                          x.key === a.key
                            ? {
                                ...x,
                                price: Math.max(0, Number(e.target.value) || 0),
                              }
                            : x,
                        ),
                      )
                    }
                  />
                </label>
              ) : (
                <span>₹{a.price}</span>
              )}
              <button
                type="button"
                className="text-red-600 underline"
                onClick={() => setAdds(adds.filter((x) => x.key !== a.key))}
              >
                {t("remove")}
              </button>
            </div>
          </li>
        ))}
      </ul>
      {picker === "add" ? (
        <VariantPicker onPick={pick} onClose={() => setPicker(null)} />
      ) : (
        <button
          type="button"
          className="underline"
          onClick={() => setPicker("add")}
        >
          + {t("addProduct")}
        </button>
      )}
      <p className="text-sm">
        {t("estimate")}: ₹{est.toFixed(2)}
        {!admin && (
          <span className="block text-xs text-gray-500">
            {t("estimateNote")}
          </span>
        )}
      </p>
    </div>
  );
}
