import { supabase } from "@/lib/supabase";
import type { DeliverySettings } from "@/hooks/useSettings";

export type DeliveryResult = { ok: boolean; reason?: string; km?: number };

export async function checkDelivery(
  lat: number,
  lng: number,
  d: DeliverySettings,
): Promise<DeliveryResult> {
  const { data, error } = await supabase.rpc("check_delivery", {
    p_lat: lat,
    p_lng: lng,
  });
  if (error || !data) return { ok: false, reason: "ERROR" };
  const r = data as DeliveryResult;
  if (!r.ok) return r;
  // optional stricter check by road distance (browser side; the server limit above always applies)
  if (
    d.routing_provider === "osrm" &&
    d.routing_url &&
    d.store_lat != null &&
    d.store_lng != null
  ) {
    try {
      const url = `${d.routing_url.replace(/\/$/, "")}/route/v1/driving/${d.store_lng},${d.store_lat};${lng},${lat}?overview=false`;
      const meters = (await (await fetch(url)).json())?.routes?.[0]?.distance;
      if (typeof meters === "number") {
        const km = Math.round((meters / 1000) * 100) / 100;
        return km > d.radius_km
          ? { ok: false, reason: "OUT_OF_AREA", km }
          : { ok: true, km };
      }
    } catch {
      /* routing server down: keep the server result */
    }
  }
  return r;
}
