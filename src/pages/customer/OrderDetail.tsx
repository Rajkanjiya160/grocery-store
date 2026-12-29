import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { one, orderError, statusColor } from "@/services/orders";
import { loc } from "@/utils/localized";
import { useCart } from "@/hooks/useCart";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";
import OrderStatusTracker from "@/components/OrderStatusTracker";
import ContactNumbers from "@/components/ContactNumbers";
import ModificationRequests from "@/components/ModificationRequests";
import OrderChangeLog from "@/components/OrderChangeLog";
import { ListSkeleton } from "@/components/Skeleton";

export default function OrderDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { t, i18n } = useTranslation("orders");
  const qc = useQueryClient();
  const { add, setQty } = useCart();
  const lang = i18n.language;
  const locale = lang === "gu" ? "gu-IN" : "en-IN";
  const [err, setErr] = useState("");
  const [info, setInfo] = useState("");
  const [showCancel, setShowCancel] = useState(false);
  const [cReason, setCReason] = useState("");
  useRealtimeRefresh("orders", [["order", id!]]);
  useRealtimeRefresh("payments", [["order", id!]]);
  useRealtimeRefresh("order_change_history", [["order-log", id!]]);

  const { data: o, isLoading } = useQuery({
    queryKey: ["order", id],
    queryFn: async () =>
      (
        await supabase
          .from("orders")
          .select("*, order_items(*), payments(*)")
          .eq("id", id!)
          .maybeSingle()
      ).data as any,
  });

  const { data: asg } = useQuery({
    queryKey: ["assignment", id],
    queryFn: async () =>
      (
        await supabase
          .from("delivery_assignments")
          .select("delivery_name,delivery_phone")
          .eq("order_id", id!)
          .maybeSingle()
      ).data as any,
  });

  if (isLoading) return <ListSkeleton />;
  if (!o)
    return (
      <p>
        {t("err.NOT_FOUND")}{" "}
        <Link to="/orders" className="underline">
          {t("back")}
        </Link>
      </p>
    );

  const pay = one<any>(o.payments);
  const showNotice =
    o.status === "PENDING" || o.status === "WAITING_FOR_CUSTOMER";
  const canEdit = ["PENDING", "ACCEPTED", "WAITING_FOR_CUSTOMER"].includes(
    o.status,
  );
  const canRequestCancel = ![
    "COMPLETED",
    "CANCELLED",
    "OUT_FOR_DELIVERY",
  ].includes(o.status);

  const arrived = async () => {
    const { error } = await supabase.rpc("mark_arrived", { p_order: id });
    setErr(error ? orderError(error.message) : "");
    qc.invalidateQueries({ queryKey: ["order", id] });
  };

  const openInvoice = async () => {
    const { data, error } = await supabase.rpc("ensure_invoice", {
      p_order: id,
    });
    if (error || !data) return setErr("err.UNKNOWN");
    nav(`/invoices/${data}`);
  };

  const sendCancel = async () => {
    setErr("");
    setInfo("");
    const { error } = await supabase.rpc("request_cancellation", {
      p_order: id,
      p_reason: cReason.trim(),
    });
    if (error) return setErr(orderError(error.message));
    setShowCancel(false);
    setCReason("");
    qc.invalidateQueries({ queryKey: ["mod-requests", id] });
  };
  const reorder = async () => {
    setInfo("");
    const ids = o.order_items.map((i: any) => i.variant_id);
    const { data } = await supabase
      .from("product_variants")
      .select(
        "id,label,label_gu,unit,selling_price,is_active,products(id,name,name_gu,is_active,product_images(url,sort_order))",
      )
      .in("id", ids);
    let skipped = o.order_items.length;
    for (const v of (data ?? []) as any[]) {
      const p = Array.isArray(v.products) ? v.products[0] : v.products;
      if (!v.is_active || !p?.is_active) continue;
      const q =
        o.order_items.find((i: any) => i.variant_id === v.id)?.quantity ?? 1;
      const img = [...(p.product_images ?? [])].sort(
        (a: any, b: any) => a.sort_order - b.sort_order,
      )[0]?.url;
      add({
        variantId: v.id,
        productId: p.id,
        name: p.name,
        nameGu: p.name_gu,
        label: v.label,
        labelGu: v.label_gu,
        unit: v.unit,
        price: Number(v.selling_price),
        image: img,
      });
      setQty(v.id, Math.min(99, q));
      skipped--;
    }
    if (skipped > 0) setInfo("reorderSkipped");
    if (skipped < o.order_items.length) nav("/cart");
  };

  const box = "rounded-2xl border bg-white p-4 space-y-2";

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link to="/orders" className="text-sm underline">
        ← {t("orders")}
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">
          {t("orderNo")} {o.order_number}
        </h1>
        <span
          className={`rounded-full px-3 py-1 text-sm ${statusColor(o.status)}`}
        >
          {t(`status.${o.status}`)}
        </span>
      </div>
      <p className="text-sm text-gray-600">
        {t("placedOn")} {new Date(o.created_at).toLocaleString(locale)}
      </p>

      <div className={box}>
        <OrderStatusTracker
          status={o.status}
          fulfilment={o.fulfilment}
          accepted={!!o.accepted_at}
        />
      </div>

      {o.status === "CANCELLED" && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {t("status.CANCELLED")}
          {o.cancel_reason && (
            <>
              {" "}
              · {t("cancelledReason")}: {o.cancel_reason}
            </>
          )}
        </div>
      )}
      {o.status === "WAITING_FOR_CUSTOMER" && (
        <div className="rounded-2xl border border-yellow-200 bg-yellow-50 p-4 text-sm">
          {t("waitingBanner")}
        </div>
      )}

      {showNotice && (
        <div className={`${box} border-green-200 bg-green-50`}>
          <p className="font-medium">{t("pendingTitle")}</p>
          <p className="text-sm">{t("pendingBody")}</p>
          <ContactNumbers />
        </div>
      )}
      {!showNotice && o.status !== "CANCELLED" && o.status !== "COMPLETED" && (
        <div className={box}>
          <ContactNumbers />
        </div>
      )}

      {o.fulfilment === "PICKUP" && o.status === "READY_FOR_PICKUP" && (
        <div className={box}>
          {o.customer_arrived_at ? (
            <p className="text-green-700">{t("arrivedDone")}</p>
          ) : (
            <button
              onClick={arrived}
              className="rounded-full bg-green-600 px-6 py-2 text-white"
            >
              {t("arrived")}
            </button>
          )}
        </div>
      )}

      {asg && !["COMPLETED", "CANCELLED"].includes(o.status) && (
        <div className={`${box} text-sm`}>
          <p className="font-medium">
            {t("billing:deliveryBy")}: {asg.delivery_name}
          </p>
          {asg.delivery_phone && (
            <a
              href={`tel:${asg.delivery_phone}`}
              className="inline-block rounded-full border px-3 py-1"
            >
              {asg.delivery_phone}
            </a>
          )}
        </div>
      )}

      {/* ===== ORDER ACTIONS: Edit / Request cancellation / Order again ===== */}
      <div className={box}>
        <div className="flex flex-wrap gap-3">
          {o.status === "COMPLETED" && (
            <button
              onClick={openInvoice}
              className="rounded-full bg-green-600 px-5 py-2 text-sm text-white"
            >
              {t("billing:viewInvoice")}
            </button>
          )}
          {canEdit && (
            <Link
              to={`/orders/${o.id}/edit`}
              className="rounded-full bg-green-600 px-5 py-2 text-sm text-white"
            >
              {t("editOrder")}
            </Link>
          )}
          {canRequestCancel && !showCancel && (
            <button
              onClick={() => setShowCancel(true)}
              className="rounded-full border border-red-300 px-5 py-2 text-sm text-red-700"
            >
              {t("requestCancel")}
            </button>
          )}
          <button
            onClick={reorder}
            className="rounded-full border px-5 py-2 text-sm"
          >
            {t("reorder")}
          </button>
        </div>
        {!canEdit && o.status !== "CANCELLED" && o.status !== "COMPLETED" && (
          <p className="text-sm text-gray-600">{t("editLocked")}</p>
        )}
        {showCancel && (
          <div className="space-y-2">
            <p className="text-sm text-gray-600">{t("cancelRequestHint")}</p>
            <textarea
              rows={2}
              maxLength={500}
              className="w-full rounded-lg border px-3 py-2"
              placeholder={t("cancelReason")}
              value={cReason}
              onChange={(e) => setCReason(e.target.value)}
            />
            <div className="flex gap-3">
              <button
                disabled={!cReason.trim()}
                onClick={sendCancel}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm text-white disabled:opacity-40"
              >
                {t("sendCancel")}
              </button>
              <button
                onClick={() => {
                  setShowCancel(false);
                  setCReason("");
                }}
                className="underline"
              >
                {t("keep")}
              </button>
            </div>
          </div>
        )}
        {info && <p className="text-sm text-yellow-700">{t(info)}</p>}
        {err && <p className="text-sm text-red-600">{t(err)}</p>}
      </div>

      <ModificationRequests orderId={o.id} admin={false} />

      <div className={box}>
        <h2 className="font-medium">{t("items")}</h2>
        <ul className="divide-y text-sm">
          {o.order_items.map((i: any) => (
            <li key={i.id} className="flex justify-between py-1.5">
              <span>
                {loc(lang, i.product_name, i.product_name_gu)} (
                {loc(lang, i.variant_label, i.variant_label_gu)}) × {i.quantity}
              </span>
              <span>₹{Number(i.line_total).toFixed(2)}</span>
            </li>
          ))}
        </ul>
        <div className="flex justify-between text-sm">
          <span>{t("subtotal")}</span>
          <span>₹{Number(o.subtotal).toFixed(2)}</span>
        </div>
        {o.fulfilment === "DELIVERY" && (
          <div className="flex justify-between text-sm">
            <span>{t("deliveryCharge")}</span>
            <span>
              {Number(o.delivery_charge) === 0
                ? t("free")
                : `₹${Number(o.delivery_charge).toFixed(2)}`}
            </span>
          </div>
        )}
        {Number(o.discount) > 0 && (
          <div className="flex justify-between text-sm">
            <span>{t("discount")}</span>
            <span>-₹{Number(o.discount).toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between text-lg font-semibold">
          <span>{t("grandTotal")}</span>
          <span>₹{Number(o.total).toFixed(2)}</span>
        </div>
      </div>

      <div className={`${box} text-sm`}>
        <p>
          <b>{t("fulfil." + o.fulfilment)}</b>
        </p>
        {o.fulfilment === "DELIVERY" ? (
          <p>
            {t("deliverTo")}: {o.addr_recipient} · {o.addr_phone}
            <br />
            {o.addr_text}
          </p>
        ) : (
          <p>
            {t("pickupAt")}:{" "}
            {o.pickup_time && new Date(o.pickup_time).toLocaleString(locale)}
          </p>
        )}
        {pay && (
          <p>
            {t("paymentLabel")}: {t(`payMethod.${pay.method}`)} ·{" "}
            {t(`payStatus.${pay.status}`)}
          </p>
        )}
        {o.notes && (
          <p>
            {t("notes")}: {o.notes}
          </p>
        )}
      </div>

      <OrderChangeLog orderId={o.id} />
    </div>
  );
}
