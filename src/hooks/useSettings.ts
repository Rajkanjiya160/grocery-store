import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { loc } from "@/utils/localized";
import { STORE_NAME } from "@/utils/config";

export type StoreSettings = {
  store_name: string;
  store_name_gu: string | null;
  logo_url: string | null;
  primary_phone: string | null;
  extra_phones: string[];
  delivery_phone: string | null;
  customer_instructions: string | null;
  customer_instructions_gu: string | null;
  upi_qr_url: string | null;
  opening_time: string | null;
  closing_time: string | null;
  address: string | null;
  address_gu: string | null;
};
export type DeliverySettings = {
  store_lat: number | null;
  store_lng: number | null;
  radius_km: number;
  min_order_amount: number;
  delivery_charge: number;
  free_delivery_above: number | null;
  home_delivery_enabled: boolean;
  pickup_enabled: boolean;
  delivery_start: string | null;
  delivery_end: string | null;
  pickup_start: string | null;
  pickup_end: string | null;
  pickup_slot_minutes: number;
  pickup_lead_minutes: number;
  routing_provider: "none" | "osrm";
  routing_url: string | null;
  geocoding_url: string | null;
};

function cached<T>(key: string): T | undefined {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : undefined;
  } catch {
    return undefined;
  }
}
function remember(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

export function useSettings() {
  const store = useQuery({
    queryKey: ["settings", "store"],
    staleTime: 60_000,
    initialData: cached<StoreSettings>("cache:store"),
    initialDataUpdatedAt: 0,
    queryFn: async () => {
      const r = (
        await supabase
          .from("store_settings")
          .select("*")
          .eq("id", 1)
          .maybeSingle()
      ).data as StoreSettings | null;
      if (r) remember("cache:store", r);
      return r;
    },
  });
  const delivery = useQuery({
    queryKey: ["settings", "delivery"],
    staleTime: 60_000,
    initialData: cached<DeliverySettings>("cache:delivery"),
    initialDataUpdatedAt: 0,
    queryFn: async () => {
      const r = (
        await supabase
          .from("delivery_settings")
          .select("*")
          .eq("id", 1)
          .maybeSingle()
      ).data as DeliverySettings | null;
      const out = r ? { ...r, radius_km: Number(r.radius_km) } : null;
      if (out) remember("cache:delivery", out);
      return out;
    },
  });
  return {
    store: store.data ?? null,
    delivery: delivery.data ?? null,
    loading: store.isLoading || delivery.isLoading,
  };
}

// empty while the settings are still loading, so the pages can show a placeholder instead of a wrong name
export function useStoreName() {
  const { store, loading } = useSettings();
  const { i18n } = useTranslation();
  if (loading) return "";
  return loc(
    i18n.language,
    store?.store_name ?? STORE_NAME,
    store?.store_name_gu,
  );
}
