import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { loc } from "@/utils/localized";

export default function OrderChangeLog({ orderId }: { orderId: string }) {
  const { t, i18n } = useTranslation("orders");
  const lang = i18n.language;
  const locale = lang === "gu" ? "gu-IN" : "en-IN";
  const { data = [] } = useQuery({
    queryKey: ["order-log", orderId],
    queryFn: async () =>
      ((
        await supabase
          .from("order_change_history")
          .select("*")
          .eq("order_id", orderId)
          .eq("action", "MODIFIED")
          .order("created_at", { ascending: true })
      ).data as any[]) ?? [],
  });
  if (data.length === 0) return null;
  const list = (arr: any[]) => (
    <ul className="ml-4 list-disc">
      {arr.map((i, n) => (
        <li key={n}>
          {loc(lang, i.name, i.name_gu)} ({loc(lang, i.label, i.label_gu)}) ×{" "}
          {i.qty} · ₹{Number(i.price)}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="space-y-3 rounded-2xl border bg-white p-4 text-sm">
      <h2 className="font-medium">{t("orderChanges")}</h2>
      <div>
        <p className="font-medium">{t("originalOrder")}</p>
        {list(data[0].details.before ?? [])}
      </div>
      {data.map((h) => (
        <div key={h.id} className="border-t pt-2">
          <p>
            <span className="text-gray-500">
              {new Date(h.created_at).toLocaleString(locale)}
            </span>{" "}
            · {t(`bySource.${h.details.source}`)}
          </p>
          {h.details.reason && (
            <p>
              {t("reasonLine")}:{" "}
              {t(`reasonText.${h.details.reason}`, {
                defaultValue: h.details.reason,
              })}
            </p>
          )}
          {h.details.note && (
            <p>
              {t("storeNote")}: {h.details.note}
            </p>
          )}
          <p>
            {t("previousTotal")}: ₹{Number(h.details.previous_total).toFixed(2)}{" "}
            → {t("updatedTotal")}: ₹{Number(h.details.new_total).toFixed(2)}
          </p>
          {list(h.details.after ?? [])}
        </div>
      ))}
    </div>
  );
}
