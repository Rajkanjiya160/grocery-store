import { type ReactNode, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { useSettings } from "@/hooks/useSettings";
import MapPicker from "@/components/MapPicker";
import { getPosition } from "@/utils/geo";
import { ListSkeleton } from "@/components/Skeleton";

const box = "w-full rounded-lg border px-3 py-2";
const hhmm = (v?: string | null) => (v ? v.slice(0, 5) : "");
const num = (v: any) => (v === "" || v == null ? null : Number(v));
const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="block text-sm font-medium">
    {label}
    <div className="mt-1 font-normal">{children}</div>
  </label>
);

export default function Settings() {
  const { t } = useTranslation("admin");
  const qc = useQueryClient();
  const { store, delivery } = useSettings();
  const [s, setS] = useState<Record<string, any>>({});
  const [d, setD] = useState<Record<string, any>>({});
  const [msg, setMsg] = useState("");
  const [hDate, setHDate] = useState("");
  const [hNote, setHNote] = useState("");
  const loaded = useRef(false);

  const [focus, setFocus] = useState(0);
  const [geoErr, setGeoErr] = useState("");

  useEffect(() => {
    if (!store || !delivery || loaded.current) return;
    loaded.current = true;
    setS({
      ...store,
      extra: (store.extra_phones ?? []).join("\n"),
      open: hhmm(store.opening_time),
      close: hhmm(store.closing_time),
    });
    setD({
      ...delivery,
      delivery_start: hhmm(delivery.delivery_start),
      delivery_end: hhmm(delivery.delivery_end),
      pickup_start: hhmm(delivery.pickup_start),
      pickup_end: hhmm(delivery.pickup_end),
    });
  }, [store, delivery]);

  const { data: holidays = [] } = useQuery({
    queryKey: ["holidays"],
    queryFn: async () =>
      ((await supabase.from("store_holidays").select("*").order("holiday_date"))
        .data as any[]) ?? [],
  });

  const bind = (st: any, set: (v: any) => void, k: string) => ({
    value: st[k] ?? "",
    onChange: (e: any) => set({ ...st, [k]: e.target.value }),
  });
  const check = (st: any, set: (v: any) => void, k: string) => (
    <input
      type="checkbox"
      checked={!!st[k]}
      onChange={(e) => set({ ...st, [k]: e.target.checked })}
    />
  );
  const pos =
    d.store_lat != null && d.store_lng != null
      ? { lat: Number(d.store_lat), lng: Number(d.store_lng) }
      : null;
  const setPos = (lat: number, lng: number) =>
    setD((p: any) => ({ ...p, store_lat: lat, store_lng: lng }));

  const save = async () => {
    setMsg("");
    if (d.home_delivery_enabled && d.store_lat == null)
      return setMsg("needLocation");
    const a = await supabase
      .from("store_settings")
      .update({
        store_name: s.store_name?.trim() || "My Grocery Store",
        store_name_gu: s.store_name_gu || null,
        primary_phone: s.primary_phone || null,
        extra_phones: (s.extra ?? "")
          .split("\n")
          .map((x: string) => x.trim())
          .filter(Boolean),
        delivery_phone: s.delivery_phone || null,
        customer_instructions: s.customer_instructions || null,
        customer_instructions_gu: s.customer_instructions_gu || null,
        opening_time: s.open || null,
        closing_time: s.close || null,
        address: s.address || null,
        address_gu: s.address_gu || null,
      })
      .eq("id", 1);
    const b = await supabase
      .from("delivery_settings")
      .update({
        store_lat: num(d.store_lat),
        store_lng: num(d.store_lng),
        radius_km: Math.min(5, Math.max(0.1, Number(d.radius_km) || 3)),
        min_order_amount: Number(d.min_order_amount) || 0,
        delivery_charge: Number(d.delivery_charge) || 0,
        free_delivery_above: num(d.free_delivery_above),
        home_delivery_enabled: !!d.home_delivery_enabled,
        pickup_enabled: !!d.pickup_enabled,
        delivery_start: d.delivery_start || null,
        delivery_end: d.delivery_end || null,
        pickup_start: d.pickup_start || null,
        pickup_end: d.pickup_end || null,
        pickup_slot_minutes: Number(d.pickup_slot_minutes) || 30,
        pickup_lead_minutes: Number(d.pickup_lead_minutes) || 0,
        routing_provider: d.routing_provider || "none",
        routing_url: d.routing_url || null,
        geocoding_url: d.geocoding_url || null,
      })
      .eq("id", 1);
    setMsg(a.error || b.error ? "saveFailed" : "saved");
    qc.invalidateQueries({ queryKey: ["settings"] });
  };

  const removeFile = async (url?: string | null) => {
    const p = url?.split("/store-assets/")[1];
    if (p) await supabase.storage.from("store-assets").remove([p]);
  };
  const upload = async (
    file: File | undefined,
    field: "logo_url" | "upi_qr_url",
  ) => {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 2 * 1024 * 1024)
      return setMsg("saveFailed");
    const path = `${field}-${Date.now()}.${file.name.split(".").pop()}`;
    const { error } = await supabase.storage
      .from("store-assets")
      .upload(path, file);
    if (error) return setMsg("saveFailed");
    const url = supabase.storage.from("store-assets").getPublicUrl(path)
      .data.publicUrl;
    await removeFile(s[field]);
    await supabase
      .from("store_settings")
      .update({ [field]: url })
      .eq("id", 1);
    setS((p: any) => ({ ...p, [field]: url }));
    qc.invalidateQueries({ queryKey: ["settings"] });
  };
  const clearImage = async (field: "logo_url" | "upi_qr_url") => {
    if (!confirm(t("deleteConfirm"))) return;
    await removeFile(s[field]);
    await supabase
      .from("store_settings")
      .update({ [field]: null })
      .eq("id", 1);
    setS((p: any) => ({ ...p, [field]: null }));
    qc.invalidateQueries({ queryKey: ["settings"] });
  };
  const imageField = (field: "logo_url" | "upi_qr_url", label: string) => (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      {s[field] && (
        <img src={s[field]} className="h-28 rounded-lg border object-contain" />
      )}
      <input
        type="file"
        accept="image/*"
        onChange={(e) => upload(e.target.files?.[0], field)}
      />
      {s[field] && (
        <button
          type="button"
          onClick={() => clearImage(field)}
          className="block text-sm text-red-600 underline"
        >
          {t("removeImage")}
        </button>
      )}
      <p className="text-xs text-gray-500">{t("uploadImage")}</p>
    </div>
  );

  const addHoliday = async () => {
    if (!hDate) return;
    const { error } = await supabase
      .from("store_holidays")
      .insert({ holiday_date: hDate, note: hNote || null });
    setMsg(error ? "saveFailed" : "saved");
    if (!error) {
      setHDate("");
      setHNote("");
      qc.invalidateQueries({ queryKey: ["holidays"] });
    }
  };
  const delHoliday = async (id: string) => {
    if (!confirm(t("deleteConfirm"))) return;
    await supabase.from("store_holidays").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["holidays"] });
  };
  const locate = async () => {
    setGeoErr("");
    try {
      const p = await getPosition();
      setPos(p.lat, p.lng);
      setFocus((k) => k + 1);
    } catch (e: any) {
      setGeoErr(e.message);
    }
  };

  if (!loaded.current && (!store || !delivery)) return <ListSkeleton />;
  const sec = "space-y-3 rounded-2xl border bg-white p-4";

  const radiusM = Math.round((Number(d.radius_km) || 3) * 1000);
  const fmt = (m: number) => (m < 1000 ? `${m} m` : `${m / 1000} km`);
  const clampKm = (m: number) => Math.min(5000, Math.max(100, m || 100)) / 1000;
  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-xl font-semibold">{t("settings")}</h1>

      <section className={sec}>
        <h2 className="font-semibold">{t("storeInfo")}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Row label={t("storeName")}>
            <input className={box} {...bind(s, setS, "store_name")} />
          </Row>
          <Row label={t("storeNameGu")}>
            <input className={box} {...bind(s, setS, "store_name_gu")} />
          </Row>
          <Row label={t("primaryPhone")}>
            <input className={box} {...bind(s, setS, "primary_phone")} />
          </Row>
          <Row label={t("deliveryPhone")}>
            <input className={box} {...bind(s, setS, "delivery_phone")} />
          </Row>
          <Row label={t("extraPhones")}>
            <textarea rows={3} className={box} {...bind(s, setS, "extra")} />
          </Row>
          <div />
          <Row label={t("instructions")}>
            <textarea
              rows={3}
              className={box}
              {...bind(s, setS, "customer_instructions")}
            />
          </Row>
          <Row label={t("instructionsGu")}>
            <textarea
              rows={3}
              className={box}
              {...bind(s, setS, "customer_instructions_gu")}
            />
          </Row>
          <Row label={t("billing:storeAddress")}>
            <textarea rows={2} className={box} {...bind(s, setS, "address")} />
          </Row>
          <Row label={t("billing:storeAddressGu")}>
            <textarea
              rows={2}
              className={box}
              {...bind(s, setS, "address_gu")}
            />
          </Row>
          <Row label={t("openTime")}>
            <input type="time" className={box} {...bind(s, setS, "open")} />
          </Row>
          <Row label={t("closeTime")}>
            <input type="time" className={box} {...bind(s, setS, "close")} />
          </Row>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {imageField("logo_url", t("logo"))}
          {imageField("upi_qr_url", t("upiQr"))}
        </div>
      </section>

      <section className={sec}>
        <h2 className="font-semibold">{t("deliverySettings")}</h2>
        <p className="text-sm font-medium">{t("storeLocation")}</p>
        <MapPicker
          store={pos}
          radiusKm={Number(d.radius_km) || 3}
          value={pos}
          onChange={setPos}
          recenterKey={focus}
        />
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <span>
            {t("latitude")}: {pos ? pos.lat.toFixed(6) : "-"}
          </span>
          <span>
            {t("longitude")}: {pos ? pos.lng.toFixed(6) : "-"}
          </span>
          <button type="button" onClick={locate} className="underline">
            {t("useMyLocation")}
          </button>
        </div>
        {geoErr && <p className="text-sm text-red-600">{t(geoErr)}</p>}
        <Row label={`${t("radius")}: ${fmt(radiusM)}`}>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={100}
              max={5000}
              step={50}
              className="flex-1"
              value={Math.min(5000, Math.max(100, radiusM))}
              onChange={(e) =>
                setD({ ...d, radius_km: Number(e.target.value) / 1000 })
              }
            />
            <input
              type="number"
              className="w-28 rounded-lg border px-2 py-1"
              value={radiusM}
              onChange={(e) =>
                setD({ ...d, radius_km: Number(e.target.value) / 1000 })
              }
              onBlur={() => setD({ ...d, radius_km: clampKm(radiusM) })}
            />
            <span className="text-sm">{t("metres")}</span>
          </div>
        </Row>
        <div className="grid gap-3 sm:grid-cols-3">
          <Row label={t("minOrder")}>
            <input
              type="number"
              className={box}
              {...bind(d, setD, "min_order_amount")}
            />
          </Row>
          <Row label={t("deliveryCharge")}>
            <input
              type="number"
              className={box}
              {...bind(d, setD, "delivery_charge")}
            />
          </Row>
          <Row label={t("freeAbove")}>
            <input
              type="number"
              className={box}
              {...bind(d, setD, "free_delivery_above")}
            />
          </Row>
          <Row label={t("deliveryStart")}>
            <input
              type="time"
              className={box}
              {...bind(d, setD, "delivery_start")}
            />
          </Row>
          <Row label={t("deliveryEnd")}>
            <input
              type="time"
              className={box}
              {...bind(d, setD, "delivery_end")}
            />
          </Row>
        </div>
        <label className="block text-sm">
          {check(d, setD, "home_delivery_enabled")} {t("homeDelivery")}
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <Row label={t("routing")}>
            <select className={box} {...bind(d, setD, "routing_provider")}>
              <option value="none">{t("routingNone")}</option>
              <option value="osrm">OSRM</option>
            </select>
          </Row>
          <Row label={t("routingUrl")}>
            <input
              className={box}
              placeholder="https://..."
              {...bind(d, setD, "routing_url")}
            />
          </Row>
          <Row label={t("geocodingUrl")}>
            <input
              className={box}
              placeholder="https://..."
              {...bind(d, setD, "geocoding_url")}
            />
          </Row>
        </div>
      </section>

      <section className={sec}>
        <h2 className="font-semibold">{t("pickupSettings")}</h2>
        <label className="block text-sm">
          {check(d, setD, "pickup_enabled")} {t("pickupEnabled")}
        </label>
        <div className="grid gap-3 sm:grid-cols-4">
          <Row label={t("pickupStart")}>
            <input
              type="time"
              className={box}
              {...bind(d, setD, "pickup_start")}
            />
          </Row>
          <Row label={t("pickupEnd")}>
            <input
              type="time"
              className={box}
              {...bind(d, setD, "pickup_end")}
            />
          </Row>
          <Row label={t("slotMinutes")}>
            <input
              type="number"
              className={box}
              {...bind(d, setD, "pickup_slot_minutes")}
            />
          </Row>
          <Row label={t("leadMinutes")}>
            <input
              type="number"
              className={box}
              {...bind(d, setD, "pickup_lead_minutes")}
            />
          </Row>
        </div>
      </section>

      {msg && <p className="text-sm">{t(msg)}</p>}
      <button
        onClick={save}
        className="rounded-lg bg-green-600 px-6 py-2 text-white"
      >
        {t("saveSettings")}
      </button>

      <section className={sec}>
        <h2 className="font-semibold">{t("holidays")}</h2>
        <div className="flex flex-wrap gap-2">
          <input
            type="date"
            className="rounded-lg border px-3 py-2"
            value={hDate}
            onChange={(e) => setHDate(e.target.value)}
          />
          <input
            className="rounded-lg border px-3 py-2"
            placeholder={t("note")}
            value={hNote}
            onChange={(e) => setHNote(e.target.value)}
          />
          <button onClick={addHoliday} className="rounded-lg border px-4">
            {t("addHoliday")}
          </button>
        </div>
        {holidays.length === 0 && (
          <p className="text-sm text-gray-500">{t("noItems")}</p>
        )}
        <ul className="divide-y text-sm">
          {holidays.map((h) => (
            <li key={h.id} className="flex justify-between py-2">
              <span>
                {h.holiday_date} {h.note && `· ${h.note}`}
              </span>
              <button
                className="text-red-600 underline"
                onClick={() => delHoliday(h.id)}
              >
                {t("delete")}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
