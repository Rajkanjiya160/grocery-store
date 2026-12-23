import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { loc } from "@/utils/localized";

type Open = { id: string; mode: "adjust" | "history" } | null;

export default function Inventory() {
  const { t, i18n } = useTranslation("admin");
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  const [open, setOpen] = useState<Open>(null);
  const [sign, setSign] = useState<1 | -1>(1);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");

  const { data = [] } = useQuery({
    queryKey: ["inventory"],
    queryFn: async () =>
      ((
        await supabase
          .from("inventory")
          .select(
            "variant_id,quantity,min_stock,product_variants(label,label_gu,unit,products(name,name_gu))",
          )
      ).data as any[]) ?? [],
  });
  const { data: txs = [] } = useQuery({
    queryKey: ["inv-history", open?.id],
    enabled: open?.mode === "history",
    queryFn: async () =>
      ((
        await supabase
          .from("inventory_transactions")
          .select("*")
          .eq("variant_id", open!.id)
          .order("created_at", { ascending: false })
          .limit(50)
      ).data as any[]) ?? [],
  });

  const nameOf = (r: any) => {
    const v = r.product_variants,
      p = v?.products;
    return `${loc(i18n.language, p?.name, p?.name_gu)} - ${loc(i18n.language, v?.label, v?.label_gu)}`;
  };
  const rows = data
    .filter((r) => nameOf(r).toLowerCase().includes(q.toLowerCase()))
    .filter((r) => !lowOnly || Number(r.quantity) <= Number(r.min_stock))
    .sort((a, b) => nameOf(a).localeCompare(nameOf(b)));

  const show = (id: string, mode: "adjust" | "history") => {
    setMsg("");
    setAmount("");
    setNote("");
    setSign(1);
    setOpen(open?.id === id && open.mode === mode ? null : { id, mode });
  };
  const submit = async () => {
    const n = (Number(amount) || 0) * sign;
    if (!open || !n) return;
    const { error } = await supabase.rpc("adjust_stock", {
      p_variant: open.id,
      p_change: n,
      p_type: "ADJUSTMENT",
      p_note: note || null,
    });
    setMsg(error ? "saveFailed" : "saved");
    if (!error) {
      setOpen(null);
      setAmount("");
      setNote("");
      qc.invalidateQueries({ queryKey: ["inventory"] });
    }
  };

  const pill = (on: boolean) =>
    `rounded-full border px-3 py-1 text-sm ${on ? "bg-green-600 text-white" : ""}`;

  const adjustPanel = (r: any) => {
    const n = (Number(amount) || 0) * sign;
    const after = Number(r.quantity) + n;
    return (
      <div className="space-y-3 border-t border-green-200 p-3">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setSign(1)}
            className={`rounded-xl py-2.5 text-sm font-semibold ${sign === 1 ? "bg-green-600 text-white" : "border bg-white"}`}
          >
            + {t("addStock")}
          </button>
          <button
            type="button"
            onClick={() => setSign(-1)}
            className={`rounded-xl py-2.5 text-sm font-semibold ${sign === -1 ? "bg-red-600 text-white" : "border bg-white"}`}
          >
            − {t("removeStock")}
          </button>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <input
            className="rounded-lg border px-3 py-2"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.001"
            placeholder={t("amountLabel")}
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace("-", ""))}
          />
          <input
            className="rounded-lg border px-3 py-2"
            placeholder={t("note")}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        {n !== 0 && (
          <p
            className={`text-sm ${after < 0 ? "text-red-600" : "text-gray-600"}`}
          >
            {t("newStock")}: {after}
          </p>
        )}
        <div className="flex gap-3">
          <button
            onClick={submit}
            disabled={!n}
            className="rounded-xl bg-green-600 px-6 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {t("save")}
          </button>
          <button onClick={() => setOpen(null)} className="text-sm underline">
            {t("cancel")}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-xl font-semibold">{t("inventory")}</h1>
      <div className="flex flex-wrap items-center gap-3">
        <input
          className="rounded-lg border px-3 py-2"
          placeholder={t("search")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <label className="text-sm">
          <input
            type="checkbox"
            checked={lowOnly}
            onChange={(e) => setLowOnly(e.target.checked)}
          />{" "}
          {t("lowOnly")}
        </label>
      </div>
      {msg && (
        <p
          className={`text-sm ${msg === "saved" ? "text-green-700" : "text-red-600"}`}
        >
          {t(msg)}
        </p>
      )}
      {rows.length === 0 && <p className="text-gray-500">{t("noItems")}</p>}

      <ul className="divide-y rounded-2xl border bg-white">
        {rows.map((r) => {
          const isLow = Number(r.quantity) <= Number(r.min_stock);
          const here = open?.id === r.variant_id ? open : null;
          return (
            <li key={r.variant_id} className={here ? "bg-green-50" : ""}>
              <div className="flex flex-wrap items-center justify-between gap-2 p-3">
                <div>
                  <p className="font-medium">{nameOf(r)}</p>
                  <p
                    className={`text-sm ${isLow ? "font-semibold text-red-600" : "text-gray-600"}`}
                  >
                    {Number(r.quantity)} {r.product_variants?.unit} ·{" "}
                    {t("minShort")} {Number(r.min_stock)}{" "}
                    {isLow && `(${t("low")})`}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    className={pill(here?.mode === "adjust")}
                    onClick={() => show(r.variant_id, "adjust")}
                  >
                    {t("adjust")}
                  </button>
                  <button
                    className={pill(here?.mode === "history")}
                    onClick={() => show(r.variant_id, "history")}
                  >
                    {t("history")}
                  </button>
                </div>
              </div>

              {here?.mode === "adjust" && adjustPanel(r)}

              {here?.mode === "history" && (
                <div className="overflow-x-auto border-t border-green-200 p-3">
                  {txs.length === 0 && (
                    <p className="text-sm text-gray-500">{t("noItems")}</p>
                  )}
                  <table className="w-full min-w-[420px] text-sm">
                    <thead>
                      <tr className="text-left">
                        <th>{t("date")}</th>
                        <th>{t("type")}</th>
                        <th>{t("qty")}</th>
                        <th>{t("note")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {txs.map((x) => (
                        <tr key={x.id} className="border-t">
                          <td className="py-1 pr-2">
                            {new Date(x.created_at).toLocaleString()}
                          </td>
                          <td className="pr-2">{x.type}</td>
                          <td className="pr-2">
                            {Number(x.quantity_change) > 0 ? "+" : ""}
                            {Number(x.quantity_change)}
                          </td>
                          <td>{x.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <button
                    onClick={() => setOpen(null)}
                    className="mt-2 text-sm underline"
                  >
                    {t("close")}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
