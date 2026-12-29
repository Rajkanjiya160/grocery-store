import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ChevronLeft, MapPin, Navigation, Phone } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { one, statusColor } from "@/services/orders";
import { billingError } from "@/services/billing";
import { loc } from "@/utils/localized";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";
import UpiQr from "@/components/UpiQr";
import { ListSkeleton } from "@/components/Skeleton";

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

  if (isLoading) return <ListSkeleton />;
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

  const card =
    "space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5";
  const bigBtn =
    "w-full rounded-2xl bg-green-600 py-3.5 text-base font-semibold text-white shadow";

  return (
    <div className="space-y-3">
      <Link
        to="/delivery"
        className="inline-flex items-center text-sm text-gray-600"
      >
        <ChevronLeft size={18} />
        {t("myDeliveries")}
      </Link>

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{o.order_number}</h1>
        <span
          className={`rounded-full px-3 py-1 text-sm font-medium ${statusColor(o.status)}`}
        >
          {t(`orders:status.${o.status}`)}
        </span>
      </div>

      <section className={card}>
        <p className="text-sm font-medium text-gray-500">{t("address")}</p>
        <p className="text-lg font-semibold">{o.addr_recipient}</p>
        <p className="flex items-start gap-2 text-gray-700">
          <MapPin size={18} className="mt-0.5 shrink-0" />
          {o.addr_text}
        </p>
        {o.notes && (
          <p className="rounded-xl bg-yellow-50 p-3 text-sm">{o.notes}</p>
        )}
        <div className="grid grid-cols-2 gap-2">
          {o.addr_phone ? (
            <a
              href={`tel:${o.addr_phone}`}
              className="flex items-center justify-center gap-2 rounded-xl border-2 border-green-600 py-2.5 font-semibold text-green-700"
            >
              <Phone size={18} />
              {t("callCustomer")}
            </a>
          ) : (
            <span />
          )}
          {o.addr_lat != null && (
            <a
              target="_blank"
              rel="noreferrer"
              href={`https://www.google.com/maps/dir/?api=1&destination=${o.addr_lat},${o.addr_lng}`}
              className="flex items-center justify-center gap-2 rounded-xl border-2 border-green-600 py-2.5 font-semibold text-green-700"
            >
              <Navigation size={18} />
              {t("openMap")}
            </a>
          )}
        </div>
      </section>

      <section className={card}>
        <ul className="divide-y text-sm">
          {o.order_items.map((i: any) => (
            <li key={i.id} className="flex justify-between gap-3 py-2">
              <span>
                {loc(lang, i.product_name, i.product_name_gu)} (
                {loc(lang, i.variant_label, i.variant_label_gu)}) × {i.quantity}
              </span>
              <span className="font-medium">
                ₹{Number(i.line_total).toFixed(2)}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-right text-2xl font-extrabold text-green-800">
          ₹{Number(o.total).toFixed(2)}
        </p>
      </section>

      {pay && o.status === "OUT_FOR_DELIVERY" && (
        <section className={card}>
          <p className="font-semibold">
            {t("amountToCollect")}: ₹{Number(pay.amount).toFixed(2)}
          </p>
          <p className="text-sm text-gray-600">
            {t(`orders:payMethod.${pay.method}`)}
          </p>
          {pay.method === "UPI_QR" && pay.status !== "PAID" && (
            <UpiQr amount={Number(pay.amount)} />
          )}
          {pay.status === "PAID" ? (
            <p className="rounded-xl bg-green-100 py-2 text-center font-semibold text-green-800">
              {t("orders:payStatus.PAID")}
            </p>
          ) : (
            <button
              onClick={paid}
              className="w-full rounded-2xl border-2 border-green-600 py-3 font-semibold text-green-700"
            >
              {t("paymentReceived")}
            </button>
          )}
        </section>
      )}

      <section className={card}>
        {o.status === "ACCEPTED" && (
          <p className="text-sm text-gray-600">{t("waitPrepare")}</p>
        )}
        {o.status === "PREPARING" && (
          <button onClick={() => run("OUT_FOR_DELIVERY")} className={bigBtn}>
            {t("startDelivery")}
          </button>
        )}
        {o.status === "OUT_FOR_DELIVERY" && (
          <button onClick={complete} className={bigBtn}>
            {t("markDelivered")}
          </button>
        )}
        {msg && <p className="text-sm text-red-600">{t(msg)}</p>}
      </section>
    </div>
  );
}
