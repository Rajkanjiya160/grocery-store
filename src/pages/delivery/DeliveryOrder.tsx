import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { one, statusColor } from "@/services/orders";
import { billingError } from "@/services/billing";
import { loc } from "@/utils/localized";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";
import UpiQr from "@/components/UpiQr";

export default function DeliveryOrder() {
  const { id } = useParams();
  const { t, i18n } = useTranslation("billing");
  const qc = useQueryClient();
  const lang = i18n.language;
  const [msg, setMsg] = useState("");
  useRealtimeRefresh("orders", [["delivery-order", id!]]);
  useRealtimeRefresh("payments", [["delivery-order", id!]]);
  const { data: o, isLoading } = useQuery({
    queryKey: ["delivery-order", id],
    queryFn: async () =>
      (
        await supabase
          .from("orders")
          .select("*, order_items(*), payments(*)")
          .eq("id", id!)
          .maybeSingle()
      ).data as any,
  });

  if (isLoading) return <p>...</p>;
  if (!o)
    return (
      <p>
        {t("orders:err.NOT_FOUND")}{" "}
        <Link to="/delivery" className="underline">
          {t("back")}
        </Link>
      </p>
    );
  const pay = one<any>(o.payments);
  const refresh = () =>
    ["delivery-order", "my-deliveries"].forEach((k) =>
      qc.invalidateQueries({ queryKey: [k] }),
    );
  const run = async (status: string) => {
    setMsg("");
    const { error } = await supabase.rpc("set_order_status", {
      p_order: id,
      p_status: status,
      p_reason: null,
    });
    if (error) return setMsg(billingError(error.message));
    refresh();
  };
  const paid = async () => {
    setMsg("");
    const { error } = await supabase.rpc("set_payment_status", {
      p_order: id,
      p_status: "PAID",
      p_note: "Collected by delivery person",
    });
    if (error) return setMsg(billingError(error.message));
    refresh();
  };
  const complete = async () => {
    if (pay?.status !== "PAID" && !confirm(t("completeUnpaid"))) return;
    await run("COMPLETED");
  };
  const box = "rounded-2xl border bg-white p-4 space-y-2";

  return (
    <div className="space-y-3">
      <Link to="/delivery" className="text-sm underline">
        ← {t("myDeliveries")}
      </Link>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">{o.order_number}</h1>
        <span
          className={`rounded-full px-3 py-1 text-sm ${statusColor(o.status)}`}
        >
          {t(`orders:status.${o.status}`)}
        </span>
      </div>

      <div className={`${box} text-sm`}>
        <p className="font-medium">{t("address")}</p>
        <p>{o.addr_recipient}</p>
        <p className="text-gray-600">{o.addr_text}</p>
        <div className="flex flex-wrap gap-2 pt-1">
          {o.addr_phone && (
            <a
              href={`tel:${o.addr_phone}`}
              className="rounded-full border px-4 py-1.5"
            >
              {t("callCustomer")} {o.addr_phone}
            </a>
          )}
          {o.addr_lat != null && (
            <a
              target="_blank"
              rel="noreferrer"
              className="rounded-full border px-4 py-1.5"
              href={`https://www.google.com/maps/dir/?api=1&destination=${o.addr_lat},${o.addr_lng}`}
            >
              {t("openMap")}
            </a>
          )}
        </div>
        {o.notes && <p className="text-gray-600">{o.notes}</p>}
      </div>

      <div className={box}>
        <ul className="divide-y text-sm">
          {o.order_items.map((i: any) => (
            <li key={i.id} className="flex justify-between py-1">
              <span>
                {loc(lang, i.product_name, i.product_name_gu)} (
                {loc(lang, i.variant_label, i.variant_label_gu)}) × {i.quantity}
              </span>
              <span>₹{Number(i.line_total).toFixed(2)}</span>
            </li>
          ))}
        </ul>
        <p className="text-right text-lg font-semibold">
          ₹{Number(o.total).toFixed(2)}
        </p>
      </div>

      {pay && o.status === "OUT_FOR_DELIVERY" && (
        <div className={box}>
          <p className="font-medium">
            {t("amountToCollect")}: ₹{Number(pay.amount).toFixed(2)} ·{" "}
            {t(`orders:payMethod.${pay.method}`)}
          </p>
          {pay.method === "UPI_QR" && pay.status !== "PAID" && (
            <UpiQr amount={Number(pay.amount)} />
          )}
          {pay.status === "PAID" ? (
            <p className="text-green-700">{t(`orders:payStatus.PAID`)}</p>
          ) : (
            <button
              onClick={paid}
              className="w-full rounded-full border border-green-600 py-2.5 text-green-700"
            >
              {t("paymentReceived")}
            </button>
          )}
        </div>
      )}

      <div className={box}>
        {o.status === "ACCEPTED" && (
          <p className="text-sm text-gray-600">{t("waitPrepare")}</p>
        )}
        {o.status === "PREPARING" && (
          <button
            onClick={() => run("OUT_FOR_DELIVERY")}
            className="w-full rounded-full bg-green-600 py-3 font-medium text-white"
          >
            {t("startDelivery")}
          </button>
        )}
        {o.status === "OUT_FOR_DELIVERY" && (
          <button
            onClick={complete}
            className="w-full rounded-full bg-green-600 py-3 font-medium text-white"
          >
            {t("markDelivered")}
          </button>
        )}
        {msg && <p className="text-sm text-red-600">{t(msg)}</p>}
      </div>
    </div>
  );
}
