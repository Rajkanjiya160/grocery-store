import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { useCart } from "@/hooks/useCart";
import { type DeliverySettings, useSettings } from "@/hooks/useSettings";
import { checkDelivery, type DeliveryResult } from "@/services/delivery";
import { orderError } from "@/services/orders";
import { loc } from "@/utils/localized";
import { useAuth } from "@/hooks/useAuth";
import { uuid } from "@/utils/uuid";

function makeSlots(d: DeliverySettings, holidays: string[], locale: string) {
  const out: { value: string; label: string }[] = [];
  const [sh, sm] = (d.pickup_start ?? "09:00").split(":").map(Number);
  const [eh, em] = (d.pickup_end ?? "21:00").split(":").map(Number);
  const earliest = Date.now() + (d.pickup_lead_minutes || 0) * 60000;
  for (let day = 0; day < 3; day++) {
    const base = new Date();
    base.setDate(base.getDate() + day);
    base.setHours(0, 0, 0, 0);
    const ymd = `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, "0")}-${String(base.getDate()).padStart(2, "0")}`;
    if (holidays.includes(ymd)) continue;
    for (
      let m = sh * 60 + sm;
      m <= eh * 60 + em;
      m += d.pickup_slot_minutes || 30
    ) {
      const t = new Date(base);
      t.setHours(0, m, 0, 0);
      if (t.getTime() >= earliest)
        out.push({
          value: t.toISOString(),
          label: t.toLocaleString(locale, {
            weekday: "short",
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
          }),
        });
    }
  }
  return out;
}

export default function Checkout() {
  const { session } = useAuth();
  const { t, i18n } = useTranslation("orders");
  const nav = useNavigate();
  const { lines, subtotal, clear } = useCart();
  const { delivery: d } = useSettings();
  const lang = i18n.language;
  const locale = lang === "gu" ? "gu-IN" : "en-IN";
  const idem = useRef(uuid());
  const placed = useRef(false);
  const [fulfil, setFulfil] = useState<"DELIVERY" | "PICKUP" | null>(null);
  const [addrId, setAddrId] = useState("");
  const [slot, setSlot] = useState("");
  const [pay, setPay] = useState<"COD" | "UPI_QR">("COD");
  const [notes, setNotes] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<DeliveryResult | null>(null);

  const { data: addrs = [] } = useQuery({
    queryKey: ["addresses", session?.user.id],
    enabled: !!session,
    queryFn: async () =>
      ((
        await supabase
          .from("addresses")
          .select("*")
          .eq("user_id", session!.user.id)
          .order("created_at")
      ).data as any[]) ?? [],
  });
  const { data: holidays = [] } = useQuery({
    queryKey: ["holiday-dates"],
    queryFn: async () =>
      (
        (await supabase.from("store_holidays").select("holiday_date")).data ??
        []
      ).map((h: any) => h.holiday_date as string),
  });

  useEffect(() => {
    if (d && fulfil === null)
      setFulfil(
        d.home_delivery_enabled
          ? "DELIVERY"
          : d.pickup_enabled
            ? "PICKUP"
            : null,
      );
  }, [d]);
  useEffect(() => {
    if (!addrId && addrs.length)
      setAddrId((addrs.find((a) => a.is_default) ?? addrs[0]).id);
  }, [addrs]);
  const addr = addrs.find((a) => a.id === addrId);

  useEffect(() => {
    setRes(null);
    if (
      fulfil !== "DELIVERY" ||
      !d ||
      !addr ||
      addr.latitude == null ||
      addr.longitude == null
    )
      return;
    let live = true;
    checkDelivery(addr.latitude, addr.longitude, d).then((r) => {
      if (live) setRes(r);
    });
    return () => {
      live = false;
    };
  }, [fulfil, addrId, d]);

  const slotList = useMemo(
    () => (d ? makeSlots(d, holidays, locale) : []),
    [d, holidays, locale],
  );
  useEffect(() => {
    if (fulfil === "PICKUP" && !slot && slotList.length)
      setSlot(slotList[0].value);
  }, [fulfil, slotList]);

  if (lines.length === 0 && !placed.current)
    return <Navigate to="/cart" replace />;
  if (!d) return <p>...</p>;

  const charge =
    fulfil === "DELIVERY"
      ? d.free_delivery_above != null && subtotal >= d.free_delivery_above
        ? 0
        : d.delivery_charge
      : 0;
  const belowMin = subtotal < d.min_order_amount;
  const canPlace =
    !busy &&
    !belowMin &&
    !!fulfil &&
    (fulfil === "PICKUP" ? !!slot : !!addr && res?.ok === true);

  const submit = async () => {
    setErr("");
    setBusy(true);
    const { data, error } = await supabase.rpc("place_order", {
      p_items: lines.map((l) => ({ variant_id: l.variantId, qty: l.qty })),
      p_fulfilment: fulfil,
      p_address_id: fulfil === "DELIVERY" ? addrId : null,
      p_pickup_time: fulfil === "PICKUP" ? slot : null,
      p_payment_method: pay,
      p_notes: notes.trim() || null,
      p_idem: idem.current,
    });
    setBusy(false);
    if (error || !data) return setErr(orderError(error?.message));
    placed.current = true;
    clear();
    nav(`/orders/${(data as any).id}`, { replace: true });
  };

  const card = "rounded-2xl border bg-white p-4 space-y-2";
  const radio = (on: boolean) =>
    `flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm ${on ? "border-green-600 bg-green-50" : ""}`;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-xl font-semibold">{t("checkout")}</h1>
      {!d.home_delivery_enabled && !d.pickup_enabled && (
        <p className="text-red-600">{t("noMethod")}</p>
      )}

      <section className={card}>
        <h2 className="font-medium">{t("deliveryMethod")}</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {d.home_delivery_enabled && (
            <label className={radio(fulfil === "DELIVERY")}>
              <input
                type="radio"
                checked={fulfil === "DELIVERY"}
                onChange={() => setFulfil("DELIVERY")}
              />{" "}
              {t("fulfil.DELIVERY")}
            </label>
          )}
          {d.pickup_enabled && (
            <label className={radio(fulfil === "PICKUP")}>
              <input
                type="radio"
                checked={fulfil === "PICKUP"}
                onChange={() => setFulfil("PICKUP")}
              />{" "}
              {t("fulfil.PICKUP")}
            </label>
          )}
        </div>

        {fulfil === "DELIVERY" && (
          <div className="space-y-2 pt-2">
            <h3 className="text-sm font-medium">{t("chooseAddress")}</h3>
            {addrs.length === 0 && (
              <p className="text-sm text-gray-600">{t("noAddress")}</p>
            )}
            {addrs.map((a) => (
              <label key={a.id} className={radio(addrId === a.id)}>
                <input
                  type="radio"
                  checked={addrId === a.id}
                  onChange={() => setAddrId(a.id)}
                />
                <span>
                  <b>{a.label}</b> · {a.recipient}
                  <br />
                  <span className="text-gray-600">
                    {[a.line1, a.landmark, a.area, a.city, a.pincode]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                </span>
              </label>
            ))}
            {addr && (addr.latitude == null || addr.longitude == null) && (
              <p className="text-sm text-red-600">{t("addressNoLocation")}</p>
            )}
            {res && !res.ok && (
              <p className="text-sm text-red-600">
                {t(
                  `err.${res.reason === "OUT_OF_AREA" || res.reason === "DISABLED" || res.reason === "NOT_CONFIGURED" ? res.reason : "INVALID_LOCATION"}`,
                )}
              </p>
            )}
            {res?.ok && <p className="text-sm text-green-700">~{res.km} km</p>}
            <Link to="/addresses" className="inline-block text-sm underline">
              {addrs.length ? t("editAddresses") : t("addAddress")}
            </Link>
          </div>
        )}

        {fulfil === "PICKUP" && (
          <div className="space-y-1 pt-2">
            <h3 className="text-sm font-medium">{t("pickupTime")}</h3>
            {slotList.length === 0 ? (
              <p className="text-sm text-red-600">{t("noSlots")}</p>
            ) : (
              <select
                className="w-full rounded-lg border px-3 py-2"
                value={slot}
                onChange={(e) => setSlot(e.target.value)}
              >
                {slotList.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </section>

      <section className={card}>
        <h2 className="font-medium">{t("paymentMethod")}</h2>
        {(["COD", "UPI_QR"] as const).map((m) => (
          <label key={m} className={radio(pay === m)}>
            <input
              type="radio"
              checked={pay === m}
              onChange={() => setPay(m)}
            />{" "}
            {t(`payMethod.${m}`)}
          </label>
        ))}
      </section>

      <section className={card}>
        <h2 className="font-medium">{t("orderNotes")}</h2>
        <textarea
          rows={2}
          maxLength={500}
          className="w-full rounded-lg border px-3 py-2"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </section>

      <section className={card}>
        <h2 className="font-medium">{t("summary")}</h2>
        <ul className="divide-y text-sm">
          {lines.map((l) => (
            <li key={l.variantId} className="flex justify-between py-1">
              <span>
                {loc(lang, l.name, l.nameGu)} ({loc(lang, l.label, l.labelGu)})
                × {l.qty}
              </span>
              <span>₹{(l.price * l.qty).toFixed(2)}</span>
            </li>
          ))}
        </ul>
        <div className="flex justify-between text-sm">
          <span>{t("subtotal")}</span>
          <span>₹{subtotal.toFixed(2)}</span>
        </div>
        {fulfil === "DELIVERY" && (
          <div className="flex justify-between text-sm">
            <span>{t("deliveryCharge")}</span>
            <span>{charge === 0 ? t("free") : `₹${charge}`}</span>
          </div>
        )}
        <div className="flex justify-between text-lg font-semibold">
          <span>{t("grandTotal")}</span>
          <span>₹{(subtotal + charge).toFixed(2)}</span>
        </div>
        {belowMin && (
          <p className="text-sm text-red-600">
            {t("minOrderNote", { amt: d.min_order_amount })}
          </p>
        )}
        <p className="text-xs text-gray-500">{t("pricesNote")}</p>
        {err && <p className="text-sm text-red-600">{t(err)}</p>}
        <button
          disabled={!canPlace}
          onClick={submit}
          className="w-full rounded-full bg-green-600 py-3 font-medium text-white disabled:opacity-40"
        >
          {busy ? t("placing") : t("placeOrder")}
        </button>
      </section>
    </div>
  );
}
