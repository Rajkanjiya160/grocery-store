import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { orderError } from "@/services/orders";
import OrderItemsEditor from "@/components/OrderItemsEditor";
import { ListSkeleton } from "@/components/Skeleton";

const REASONS = [
  "CUSTOMER_PHONE",
  "PRODUCT_UNAVAILABLE",
  "QUANTITY_UNAVAILABLE",
  "SUBSTITUTION_AGREED",
  "OTHER",
];
const toLocalInput = (iso?: string | null) =>
  iso
    ? new Date(
        new Date(iso).getTime() - new Date(iso).getTimezoneOffset() * 60000,
      )
        .toISOString()
        .slice(0, 16)
    : "";
const box = "rounded-2xl border bg-white p-4 space-y-3";
const inp = "w-full rounded-lg border px-3 py-2 text-sm";

export default function ModifyOrder() {
  const { id } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const { t } = useTranslation("orders");
  const [changes, setChanges] = useState<any[]>([]);
  const [reason, setReason] = useState("CUSTOMER_PHONE");
  const [note, setNote] = useState("");
  const [charge, setCharge] = useState<string | null>(null);
  const [disc, setDisc] = useState<string | null>(null);
  const [det, setDet] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const { data: o, isLoading } = useQuery({
    queryKey: ["admin-modify", id],
    queryFn: async () =>
      (
        await supabase
          .from("orders")
          .select("*, order_items(*)")
          .eq("id", id!)
          .maybeSingle()
      ).data as any,
  });

  if (isLoading) return <ListSkeleton />;
  if (!o) return <p>{t("err.NOT_FOUND")}</p>;
  if (
    !["PENDING", "ACCEPTED", "WAITING_FOR_CUSTOMER", "PREPARING"].includes(
      o.status,
    )
  )
    return (
      <div className="space-y-2">
        <p>{t("modifyLocked")}</p>
        <Link to={`/admin/orders/${id}`} className="underline">
          {t("back")}
        </Link>
      </div>
    );

  const chargeChanged =
    charge !== null && Number(charge) !== Number(o.delivery_charge);
  const discChanged = disc !== null && Number(disc) !== Number(o.discount);
  const dirty = changes.length > 0 || chargeChanged || discChanged;
  const done = () =>
    [
      "admin-order",
      "admin-order-history",
      "order-log",
      "mod-requests",
      "admin-orders",
      "inventory",
    ].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));

  const save = async () => {
    setMsg("");
    const { error } = await supabase.rpc("admin_modify_order", {
      p_order: id,
      p_changes: changes,
      p_reason: reason,
      p_note: note || null,
      p_delivery_charge: chargeChanged ? Number(charge) : null,
      p_discount: discChanged ? Number(disc) : null,
    });
    if (error) return setMsg(orderError(error.message));
    done();
    nav(`/admin/orders/${id}`, { replace: true });
  };
  const saveDetails = async () => {
    setMsg("");
    const { error } = await supabase.rpc("admin_update_details", {
      p_order: id,
      p_recipient: det.recipient ?? null,
      p_phone: det.phone ?? null,
      p_addr_text: det.address ?? null,
      p_pickup_time: det.pickup ? new Date(det.pickup).toISOString() : null,
      p_notes: det.notes ?? null,
    });
    if (error) return setMsg(orderError(error.message));
    setDet({});
    done();
    setMsg("saved");
  };
  const dv = (k: string, orig: any) => det[k] ?? orig ?? "";
  const setD = (k: string) => (e: any) =>
    setDet({ ...det, [k]: e.target.value });

  return (
    <div className="max-w-3xl space-y-4">
      <Link to={`/admin/orders/${id}`} className="text-sm underline">
        ← {o.order_number}
      </Link>
      <h1 className="text-xl font-semibold">
        {t("modifyOrder")} · {o.order_number}
      </h1>
      <p className="rounded-xl bg-yellow-50 p-3 text-sm">{t("modifyHint")}</p>

      <div className={box}>
        <OrderItemsEditor items={o.order_items} admin onChange={setChanges} />
        <div className="grid gap-3 sm:grid-cols-2">
          {o.fulfilment === "DELIVERY" && (
            <label className="text-sm font-medium">
              {t("deliveryChargeEdit")}
              <input
                type="number"
                min={0}
                step="0.01"
                className={`${inp} mt-1`}
                value={charge ?? o.delivery_charge}
                onChange={(e) => setCharge(e.target.value)}
              />
            </label>
          )}
          <label className="text-sm font-medium">
            {t("discountEdit")}
            <input
              type="number"
              min={0}
              step="0.01"
              className={`${inp} mt-1`}
              value={disc ?? o.discount}
              onChange={(e) => setDisc(e.target.value)}
            />
          </label>
          <label className="text-sm font-medium">
            {t("modifyReason")}
            <select
              className={`${inp} mt-1`}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            >
              {REASONS.map((r) => (
                <option key={r} value={r}>
                  {t(`reasonText.${r}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium">
            {t("noteToCustomer")}
            <input
              className={`${inp} mt-1`}
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
        </div>
        {msg && (
          <p
            className={`text-sm ${msg === "saved" ? "text-green-700" : "text-red-600"}`}
          >
            {t(msg)}
          </p>
        )}
        <button
          disabled={!dirty}
          onClick={save}
          className="rounded-lg bg-green-600 px-6 py-2 text-white disabled:opacity-40"
        >
          {t("saveChanges")}
        </button>
      </div>

      <div className={box}>
        <h2 className="font-medium">{t("orderDetails")}</h2>
        {o.fulfilment === "DELIVERY" ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium">
              {t("recipient")}
              <input
                className={`${inp} mt-1`}
                value={dv("recipient", o.addr_recipient)}
                onChange={setD("recipient")}
              />
            </label>
            <label className="text-sm font-medium">
              {t("phone")}
              <input
                className={`${inp} mt-1`}
                maxLength={10}
                value={dv("phone", o.addr_phone)}
                onChange={setD("phone")}
              />
            </label>
            <label className="text-sm font-medium sm:col-span-2">
              {t("address")}
              <textarea
                rows={2}
                className={`${inp} mt-1`}
                value={dv("address", o.addr_text)}
                onChange={setD("address")}
              />
            </label>
          </div>
        ) : (
          <label className="text-sm font-medium">
            {t("pickupTime")}
            <input
              type="datetime-local"
              className={`${inp} mt-1`}
              value={det.pickup ?? toLocalInput(o.pickup_time)}
              onChange={setD("pickup")}
            />
          </label>
        )}
        <label className="text-sm font-medium">
          {t("notes")}
          <textarea
            rows={2}
            maxLength={500}
            className={`${inp} mt-1`}
            value={dv("notes", o.notes)}
            onChange={setD("notes")}
          />
        </label>
        <button
          disabled={Object.keys(det).length === 0}
          onClick={saveDetails}
          className="rounded-lg border px-6 py-2 disabled:opacity-40"
        >
          {t("saveDetails")}
        </button>
      </div>
    </div>
  );
}
