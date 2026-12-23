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

export function useSettings() {
  const store = useQuery({
    queryKey: ["settings", "store"],
    staleTime: 60_000,
    queryFn: async () =>
      (
        await supabase
          .from("store_settings")
          .select("*")
          .eq("id", 1)
          .maybeSingle()
      ).data as StoreSettings | null,
  });
  const delivery = useQuery({
    queryKey: ["settings", "delivery"],
    staleTime: 60_000,
    queryFn: async () => {
      const r = (
        await supabase
          .from("delivery_settings")
          .select("*")
          .eq("id", 1)
          .maybeSingle()
      ).data as DeliverySettings | null;
      return r ? { ...r, radius_km: Number(r.radius_km) } : null;
    },
  });
  return {
    store: store.data ?? null,
    delivery: delivery.data ?? null,
    loading: store.isLoading || delivery.isLoading,
  };
}

export function useStoreName() {
  const { store } = useSettings();
  const { i18n } = useTranslation();
  return loc(
    i18n.language,
    store?.store_name ?? STORE_NAME,
    store?.store_name_gu,
  );
}
