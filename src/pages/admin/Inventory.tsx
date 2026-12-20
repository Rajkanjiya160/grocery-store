import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { loc } from "@/utils/localized";

export default function Inventory() {
  const { t, i18n } = useTranslation("admin");
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  const [adj, setAdj] = useState<{ id: string; name: string } | null>(null);
  const [hist, setHist] = useState<string | null>(null);
  const [change, setChange] = useState("");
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
    queryKey: ["inv-history", hist],
    enabled: !!hist,
    queryFn: async () =>
      ((
        await supabase
          .from("inventory_transactions")
          .select("*")
          .eq("variant_id", hist!)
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

  const submit = async () => {
    const n = Number(change);
    if (!adj || !n) return;
    const { error } = await supabase.rpc("adjust_stock", {
      p_variant: adj.id,
      p_change: n,
      p_type: "ADJUSTMENT",
      p_note: note || null,
    });
    setMsg(error ? "saveFailed" : "saved");
    if (!error) {
      setAdj(null);
      setChange("");
      setNote("");
      qc.invalidateQueries({ queryKey: ["inventory"] });
    }
  };

  return (
    <div className="space-y-4">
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
      {msg && <p className="text-sm">{t(msg)}</p>}
      {rows.length === 0 && <p>{t("noItems")}</p>}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm">
          <thead>
            <tr className="border-b text-left">
              <th className="p-2">{t("product")}</th>
              <th>{t("stock")}</th>
              <th>{t("minShort")}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const isLow = Number(r.quantity) <= Number(r.min_stock);
              return (
                <tr key={r.variant_id} className="border-b">
                  <td className="p-2">{nameOf(r)}</td>
                  <td className={isLow ? "font-semibold text-red-600" : ""}>
                    {Number(r.quantity)} {r.product_variants?.unit}{" "}
                    {isLow && `(${t("low")})`}
                  </td>
                  <td>{Number(r.min_stock)}</td>
                  <td className="space-x-3 whitespace-nowrap">
                    <button
                      className="underline"
                      onClick={() =>
                        setAdj({ id: r.variant_id, name: nameOf(r) })
                      }
                    >
                      {t("adjust")}
                    </button>
                    <button
                      className="underline"
                      onClick={() => setHist(r.variant_id)}
                    >
                      {t("history")}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {adj && (
        <div className="max-w-md space-y-2 rounded-lg border p-3">
          <p className="font-medium">{adj.name}</p>
          <input
            className="w-full rounded-lg border px-3 py-2"
            type="number"
            step="0.001"
            placeholder={t("change")}
            value={change}
            onChange={(e) => setChange(e.target.value)}
          />
          <input
            className="w-full rounded-lg border px-3 py-2"
            placeholder={t("note")}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="flex gap-3">
            <button
              onClick={submit}
              className="rounded-lg bg-green-600 px-4 py-2 text-white"
            >
              {t("save")}
            </button>
            <button onClick={() => setAdj(null)} className="underline">
              {t("cancel")}
            </button>
          </div>
        </div>
      )}

      {hist && (
        <div className="rounded-lg border p-3">
          <button onClick={() => setHist(null)} className="mb-2 underline">
            {t("close")}
          </button>
          <table className="w-full text-sm">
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
                  <td>{new Date(x.created_at).toLocaleString()}</td>
                  <td>{x.type}</td>
                  <td>
                    {Number(x.quantity_change) > 0 ? "+" : ""}
                    {Number(x.quantity_change)}
                  </td>
                  <td>{x.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
