import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { one, statusColor } from "@/services/orders";
import { loc } from "@/utils/localized";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";
import OrderStatusTracker from "@/components/OrderStatusTracker";
import ModificationRequests from "@/components/ModificationRequests";
import OrderChangeLog from "@/components/OrderChangeLog";
import { billingError } from "@/services/billing";
import AssignDelivery from "@/components/AssignDelivery";
import UpiQr from "@/components/UpiQr";
import { ListSkeleton } from "@/components/Skeleton";

const nextStatuses = (o: any): string[] => {
  switch (o.status) {
    case "PENDING":
      return ["ACCEPTED", "WAITING_FOR_CUSTOMER"];
    case "ACCEPTED":
      return ["PREPARING", "WAITING_FOR_CUSTOMER"];
    case "WAITING_FOR_CUSTOMER":
      return ["ACCEPTED"];
    case "PREPARING":
      return [
        o.fulfilment === "PICKUP" ? "READY_FOR_PICKUP" : "OUT_FOR_DELIVERY",
      ];
    case "READY_FOR_PICKUP":
    case "OUT_FOR_DELIVERY":
      return ["COMPLETED"];
    default:
      return [];
  }
};

export default function AdminOrderDetail() {
  const { id } = useParams();
  const { t, i18n } = useTranslation("orders");
  const qc = useQueryClient();
  const lang = i18n.language;
  const locale = lang === "gu" ? "gu-IN" : "en-IN";
  const [msg, setMsg] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");
  const [payNote, setPayNote] = useState("");
  useRealtimeRefresh("orders", [["admin-order", id!]]);
  useRealtimeRefresh("payments", [["admin-order", id!]]);

  const { data: o, isLoading } = useQuery({
    queryKey: ["admin-order", id],
    queryFn: async () =>
      (
        await supabase
          .from("orders")
          .select("*, order_items(*), payments(*)")
          .eq("id", id!)
          .maybeSingle()
      ).data as any,
  });
  const { data: hist = [] } = useQuery({
    queryKey: ["admin-order-history", id],
    queryFn: async () =>
      ((
        await supabase
          .from("order_change_history")
          .select("*")
          .eq("order_id", id!)
          .order("created_at", { ascending: false })
      ).data as any[]) ?? [],
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin-order", id] });
    qc.invalidateQueries({ queryKey: ["admin-order-history", id] });
    qc.invalidateQueries({ queryKey: ["inventory"] });
  };
  const run = async (status: string, why?: string) => {
    setMsg("");
    const { error } = await supabase.rpc("set_order_status", {
      p_order: id,
      p_status: status,
      p_reason: why ?? null,
    });
    if (error) return setMsg(billingError(error.message));
    setCancelling(false);
    setReason("");
    setMsg("saved");
    refresh();
  };
  const setPayment = async (status: string) => {
    setMsg("");
    const { error } = await supabase.rpc("set_payment_status", {
      p_order: id,
      p_status: status,
      p_note: payNote || null,
    });
    if (error) return setMsg(billingError(error.message));
    setPayNote("");
    setMsg("saved");
    refresh();
  };

  if (isLoading) return <ListSkeleton />;
  if (!o)
    return (
      <p>
        {t("err.NOT_FOUND")}{" "}
        <Link to="/admin/orders" className="underline">
          {t("back")}
        </Link>
      </p>
    );
  const pay = one<any>(o.payments);
  const box = "rounded-2xl border bg-white p-4 space-y-2";
  const btn = "rounded-lg px-4 py-2 text-sm";
  const histText = (h: any) =>
    h.action === "ORDER_PLACED"
      ? t("hist.placed")
      : h.action === "STATUS"
        ? `${t(`status.${h.details.from}`)} → ${t(`status.${h.details.to}`)}${h.details.reason ? ` (${h.details.reason})` : ""}`
        : h.action === "PAYMENT"
          ? `${t("paymentLabel")}: ${t(`payStatus.${h.details.status}`)}${h.details.note ? ` (${h.details.note})` : ""}`
          : h.action === "MODIFIED"
            ? `${t("histModified")}: ₹${Number(h.details.previous_total)} → ₹${Number(h.details.new_total)}`
            : h.action === "MOD_REQUESTED"
              ? t("histRequested")
              : h.action === "MOD_APPROVED"
                ? t("histApproved")
                : h.action === "MOD_REJECTED"
                  ? t("histRejected")
                  : h.action === "MOD_WITHDRAWN"
                    ? t("histWithdrawn")
                    : h.action === "DETAILS_UPDATED"
                      ? t("histDetails")
                      : h.action === "CANCEL_REQUESTED"
                        ? t("histCancelRequested")
                        : h.action === "DELIVERY_ASSIGNED"
                          ? `${t("billing:deliveryBy")}: ${h.details.delivery_person}`
                          : h.action === "DELIVERY_UNASSIGNED"
                            ? t("billing:unassign")
                            : h.action;

  return (
    <div className="max-w-3xl space-y-4">
      <Link to="/admin/orders" className="text-sm underline">
        ← {t("adminOrders")}
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">{o.order_number}</h1>
        <span
          className={`rounded-full px-3 py-1 text-sm ${statusColor(o.status)}`}
        >
          {t(`status.${o.status}`)}
        </span>
      </div>
      <div className={box}>
        <OrderStatusTracker
          status={o.status}
          fulfilment={o.fulfilment}
          accepted={!!o.accepted_at}
        />
      </div>
      {o.customer_arrived_at && o.status === "READY_FOR_PICKUP" && (
        <div className="rounded-2xl border border-green-300 bg-green-50 p-3 text-sm">
          {t("arrivedAt")}:{" "}
          {new Date(o.customer_arrived_at).toLocaleString(locale)}
        </div>
      )}

      <div className={`${box} text-sm`}>
        <p className="font-medium">
          {t("customer")}: {o.customer_name}
        </p>
        {o.customer_phone && (
          <a
            href={`tel:${o.customer_phone}`}
            className="inline-block rounded-full border px-3 py-1"
          >
            {t("call")} {o.customer_phone}
          </a>
        )}
        <p>
          {t("fulfil." + o.fulfilment)} · {t("placedOn")}{" "}
          {new Date(o.created_at).toLocaleString(locale)}
        </p>
        {o.fulfilment === "DELIVERY" ? (
          <>
            <p>
              {o.addr_recipient} · {o.addr_phone}
              <br />
              {o.addr_text}
            </p>
            {o.distance_km && (
              <p>
                {t("distance")}: {Number(o.distance_km)} km
              </p>
            )}
            {o.addr_lat != null && (
              <a
                className="underline"
                target="_blank"
                rel="noreferrer"
                href={`https://www.google.com/maps?q=${o.addr_lat},${o.addr_lng}`}
              >
                {t("openMap")}
              </a>
            )}
          </>
        ) : (
          <p>
            {t("pickupAt")}:{" "}
            {o.pickup_time && new Date(o.pickup_time).toLocaleString(locale)}
          </p>
        )}
        {o.notes && (
          <p>
            {t("notes")}: {o.notes}
          </p>
        )}
        {o.cancel_reason && (
          <p className="text-red-700">
            {t("cancelledReason")}: {o.cancel_reason}
          </p>
        )}
      </div>

      <div className={box}>
        <h2 className="font-medium">{t("items")}</h2>
        <ul className="divide-y text-sm">
          {o.order_items.map((i: any) => (
            <li key={i.id} className="flex justify-between py-1.5">
              <span>
                {loc(lang, i.product_name, i.product_name_gu)} (
                {loc(lang, i.variant_label, i.variant_label_gu)}) × {i.quantity}{" "}
                @ ₹{Number(i.unit_price)}
              </span>
              <span>₹{Number(i.line_total).toFixed(2)}</span>
            </li>
          ))}
        </ul>
        <div className="flex justify-between text-sm">
          <span>{t("subtotal")}</span>
          <span>₹{Number(o.subtotal).toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span>{t("deliveryCharge")}</span>
          <span>₹{Number(o.delivery_charge).toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-lg font-semibold">
          <span>{t("grandTotal")}</span>
          <span>₹{Number(o.total).toFixed(2)}</span>
        </div>
      </div>

      <ModificationRequests orderId={o.id} admin />

      {o.fulfilment === "DELIVERY" &&
        ["ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY"].includes(o.status) && (
          <AssignDelivery orderId={o.id} status={o.status} />
        )}

      <div className={box}>
        <h2 className="font-medium">{t("actions")}</h2>
        <div className="flex flex-wrap gap-2">
          {[
            "PENDING",
            "ACCEPTED",
            "WAITING_FOR_CUSTOMER",
            "PREPARING",
          ].includes(o.status) && (
            <Link
              to={`/admin/orders/${o.id}/modify`}
              className={`${btn} border`}
            >
              {t("modifyOrder")}
            </Link>
          )}
          {nextStatuses(o).map((s) => (
            <button
              key={s}
              onClick={() => run(s)}
              className={`${btn} ${s === "WAITING_FOR_CUSTOMER" ? "border" : "bg-green-600 text-white"}`}
            >
              {s === "ACCEPTED" && o.status === "WAITING_FOR_CUSTOMER"
                ? t("act.RESUME")
                : t(`act.${s}`)}
            </button>
          ))}
          {!["COMPLETED", "CANCELLED"].includes(o.status) && !cancelling && (
            <button
              onClick={() => setCancelling(true)}
              className={`${btn} border border-red-300 text-red-700`}
            >
              {t("cancelOrder")}
            </button>
          )}
        </div>
        {cancelling && (
          <div className="space-y-2">
            <textarea
              rows={2}
              className="w-full rounded-lg border px-3 py-2"
              placeholder={t("cancelReason")}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
            <div className="flex gap-3">
              <button
                onClick={() => run("CANCELLED", reason)}
                className={`${btn} bg-red-600 text-white`}
              >
                {t("confirmCancel")}
              </button>
              <button
                onClick={() => {
                  setCancelling(false);
                  setReason("");
                }}
                className="underline"
              >
                {t("keep")}
              </button>
            </div>
          </div>
        )}
        {msg && (
          <p
            className={`text-sm ${msg === "saved" ? "text-green-700" : "text-red-600"}`}
          >
            {t(msg)}
          </p>
        )}
      </div>

      <OrderChangeLog orderId={o.id} />

      {pay && (
        <div className={box}>
          <h2 className="font-medium">{t("paymentPanel")}</h2>
          <p className="text-sm">
            {t(`payMethod.${pay.method}`)} · ₹{Number(pay.amount).toFixed(2)} ·{" "}
            {pay.method === "UPI_QR" && pay.status === "PENDING" && (
              <UpiQr amount={Number(pay.amount)} />
            )}
            <b>{t(`payStatus.${pay.status}`)}</b>
          </p>
          {pay.note && <p className="text-sm text-gray-600">{pay.note}</p>}
          <input
            className="w-full rounded-lg border px-3 py-2 text-sm"
            placeholder={t("paymentNote")}
            value={payNote}
            onChange={(e) => setPayNote(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            {pay.status !== "PAID" && (
              <button
                onClick={() => setPayment("PAID")}
                className={`${btn} bg-green-600 text-white`}
              >
                {t("markPaid")}
              </button>
            )}
            {pay.status !== "FAILED" && (
              <button
                onClick={() => setPayment("FAILED")}
                className={`${btn} border`}
              >
                {t("markFailed")}
              </button>
            )}
            {pay.status === "PAID" && (
              <button
                onClick={() => setPayment("REFUNDED")}
                className={`${btn} border`}
              >
                {t("markRefunded")}
              </button>
            )}
            {pay.status !== "PENDING" && (
              <button
                onClick={() => setPayment("PENDING")}
                className={`${btn} border`}
              >
                {t("markPending")}
              </button>
            )}
          </div>
        </div>
      )}

      <div className={box}>
        <h2 className="font-medium">{t("history")}</h2>
        <ul className="divide-y text-sm">
          {hist.map((h) => (
            <li key={h.id} className="py-1.5">
              <span className="text-gray-500">
                {new Date(h.created_at).toLocaleString(locale)}
              </span>{" "}
              · {histText(h)}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
