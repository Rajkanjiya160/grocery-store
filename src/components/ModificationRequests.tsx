import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { orderError } from "@/services/orders";
import { loc } from "@/utils/localized";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";

export default function ModificationRequests({
  orderId,
  admin,
}: {
  orderId: string;
  admin: boolean;
}) {
  const { t, i18n } = useTranslation("orders");
  const qc = useQueryClient();
  const lang = i18n.language;
  const locale = lang === "gu" ? "gu-IN" : "en-IN";
  const [sel, setSel] = useState<Record<string, string[]>>({});
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");
  useRealtimeRefresh("order_modification_requests", [
    ["mod-requests", orderId],
  ]);

  const { data = [] } = useQuery({
    queryKey: ["mod-requests", orderId],
    queryFn: async () =>
      ((
        await supabase
          .from("order_modification_requests")
          .select("*, order_modification_items(*)")
          .eq("order_id", orderId)
          .order("created_at", { ascending: false })
      ).data as any[]) ?? [],
  });
  if (data.length === 0) return null;

  const itemsOf = (r: any) =>
    [...r.order_modification_items].sort((a, b) => a.seq - b.seq);
  const selected = (r: any) => sel[r.id] ?? itemsOf(r).map((i: any) => i.id);
  const toggle = (r: any, id: string) => {
    const cur = selected(r);
    setSel({
      ...sel,
      [r.id]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id],
    });
  };
  const nm = (s: any) =>
    `${loc(lang, s.name, s.name_gu)} (${loc(lang, s.label, s.label_gu)})`;
  const text = (i: any) => {
    const s = i.snapshot ?? {},
      old = s.old;
    return i.action === "ADD"
      ? `${t("chg.ADD")}: ${nm(s)} × ${i.quantity}`
      : i.action === "REMOVE"
        ? `${t("chg.REMOVE")}: ${nm(old)}`
        : i.action === "SET_QTY"
          ? `${t("chg.SET_QTY")}: ${nm(old)} ${old.qty} → ${i.quantity}`
          : `${t("chg.REPLACE")}: ${nm(old)} → ${nm(s)} × ${i.quantity}`;
  };
  const refresh = () =>
    [
      "mod-requests",
      "admin-order",
      "order",
      "admin-order-history",
      "order-log",
      "inventory",
      "my-orders",
    ].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));

  const decide = async (r: any, approve: boolean) => {
    setMsg("");
    const ids = selected(r);
    if (approve && r.order_modification_items.length > 0 && ids.length === 0)
      return setMsg("selectAtLeastOne");
    const { error } = await supabase.rpc("decide_modification", {
      p_request: r.id,
      p_approve: approve,
      p_item_ids: approve ? ids : null,
      p_note: note || null,
    });
    if (error) return setMsg(orderError(error.message));
    setNote("");
    refresh();
  };
  const withdraw = async (r: any) => {
    if (!confirm(t("withdraw") + "?")) return;
    const { error } = await supabase.rpc("withdraw_modification_request", {
      p_request: r.id,
    });
    setMsg(error ? orderError(error.message) : "");
    refresh();
  };

  return (
    <div className="space-y-3 rounded-2xl border bg-white p-4">
      <h2 className="font-medium">{t("requests")}</h2>
      {msg && <p className="text-sm text-red-600">{t(msg)}</p>}
      {data.map((r) => (
        <div
          key={r.id}
          className={`space-y-2 rounded-xl border p-3 text-sm ${r.status === "PENDING" ? "border-yellow-300 bg-yellow-50" : ""}`}
        >
          <div className="flex flex-wrap justify-between gap-2">
            <b>{r.kind === "CANCEL" ? t("reqCancel") : t("reqEdit")}</b>
            <span>
              {t(`reqStatus.${r.status}`)} ·{" "}
              {new Date(r.created_at).toLocaleString(locale)}
            </span>
          </div>
          {r.reason && (
            <p>
              {t("reasonLine")}: {r.reason}
            </p>
          )}
          {r.instructions && (
            <p>
              {t("instrLine")}: {r.instructions}
            </p>
          )}
          <ul className="space-y-1">
            {itemsOf(r).map((i: any) => (
              <li key={i.id} className="flex items-start gap-2">
                {admin && r.status === "PENDING" && (
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={selected(r).includes(i.id)}
                    onChange={() => toggle(r, i.id)}
                  />
                )}
                <span>
                  {text(i)}{" "}
                  <i className="text-gray-500">
                    ({t(`itemStatus.${i.status}`)})
                  </i>
                </span>
              </li>
            ))}
          </ul>
          <p>
            {t("previousTotal")}: ₹{Number(r.previous_total).toFixed(2)}
            {r.new_total != null && (
              <>
                {" "}
                · {t("updatedTotal")}: ₹{Number(r.new_total).toFixed(2)}
              </>
            )}
          </p>
          {r.admin_note && (
            <p>
              {t("storeNote")}: {r.admin_note}
            </p>
          )}
          {r.status === "PENDING" && admin && (
            <div className="space-y-2">
              <input
                className="w-full rounded-lg border px-3 py-2"
                placeholder={t("decisionNote")}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              <div className="flex gap-2">
                <button
                  onClick={() => decide(r, true)}
                  className="rounded-lg bg-green-600 px-4 py-2 text-white"
                >
                  {r.kind === "CANCEL" ? t("confirmCancel") : t("approve")}
                </button>
                <button
                  onClick={() => decide(r, false)}
                  className="rounded-lg border px-4 py-2"
                >
                  {t("reject")}
                </button>
              </div>
            </div>
          )}
          {r.status === "PENDING" && !admin && (
            <button
              onClick={() => withdraw(r)}
              className="text-red-600 underline"
            >
              {t("withdraw")}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
