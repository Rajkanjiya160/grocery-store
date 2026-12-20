import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import MapPicker from "@/components/MapPicker";
import { useSettings } from "@/hooks/useSettings";
import { checkDelivery, type DeliveryResult } from "@/services/delivery";
import { getPosition } from "@/utils/geo";

type Pt = { lat: number; lng: number };
export default function LocationPicker({
  value,
  onChange,
}: {
  value: Pt | null;
  onChange: (lat: number, lng: number) => void;
}) {
  const { t } = useTranslation("customer");
  const { delivery: d } = useSettings();
  const [res, setRes] = useState<DeliveryResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const [focus, setFocus] = useState(0);

  useEffect(() => {
    if (!value || !d) {
      setRes(null);
      return;
    }
    let live = true;
    setBusy(true);
    checkDelivery(value.lat, value.lng, d).then((r) => {
      if (live) {
        setRes(r);
        setBusy(false);
      }
    });
    return () => {
      live = false;
    };
  }, [value?.lat, value?.lng, d]);

  const locate = async () => {
    setErr("");
    try {
      const p = await getPosition();
      onChange(p.lat, p.lng);
      setFocus((k) => k + 1);
    } catch (e: any) {
      setErr(e.message);
    }
  };
  const search = async () => {
    if (!d?.geocoding_url || !q.trim()) return;
    setErr("");
    try {
      const j = await (
        await fetch(
          `${d.geocoding_url.replace(/\/$/, "")}/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(q)}`,
        )
      ).json();
      if (j[0]) {
        onChange(Number(j[0].lat), Number(j[0].lon));
        setFocus((k) => k + 1);
      } else setErr("customer:locDenied");
    } catch {
      setErr("customer:locDenied");
    }
  };

  const store =
    d && d.store_lat != null && d.store_lng != null
      ? { lat: d.store_lat, lng: d.store_lng }
      : null;
  const msg = !res
    ? ""
    : res.ok
      ? "deliveryAvailable"
      : res.reason === "OUT_OF_AREA"
        ? "outsideArea"
        : res.reason === "DISABLED"
          ? "deliveryOff"
          : res.reason === "NOT_CONFIGURED"
            ? "notConfigured"
            : "invalidLoc";

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{t("pickLocation")}</p>
      {d?.geocoding_url && (
        <div className="flex gap-2">
          <input
            className="flex-1 rounded-lg border px-3 py-2"
            placeholder={t("searchAddress")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) =>
              e.key === "Enter" && (e.preventDefault(), search())
            }
          />
          <button
            type="button"
            onClick={search}
            className="rounded-lg border px-4"
          >
            {t("search")}
          </button>
        </div>
      )}
      <button type="button" onClick={locate} className="text-sm underline">
        {t("useMyLocation")}
      </button>
      <MapPicker
        store={store}
        radiusKm={d?.radius_km ?? 3}
        value={value}
        onChange={onChange}
        recenterKey={focus}
      />
      {busy && <p className="text-sm text-gray-500">{t("checking")}</p>}
      {!busy && msg && (
        <p className={`text-sm ${res?.ok ? "text-green-700" : "text-red-600"}`}>
          {t(msg, { km: res?.km })}
        </p>
      )}
      {err && <p className="text-sm text-red-600">{t(err)}</p>}
    </div>
  );
}
