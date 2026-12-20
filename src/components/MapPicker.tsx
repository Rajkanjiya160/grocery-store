import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

type Pt = { lat: number; lng: number };
type Props = {
  store: Pt | null;
  radiusKm: number;
  value: Pt | null;
  onChange: (lat: number, lng: number) => void;
  height?: number;
  recenterKey?: number; // change this number to zoom the map to the current pin
};

export default function MapPicker({
  store,
  radiusKm,
  value,
  onChange,
  height = 300,
  recenterKey = 0,
}: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layers = useRef<{ store: L.Layer[]; pin?: L.CircleMarker }>({
    store: [],
  });
  const cb = useRef(onChange);
  cb.current = onChange;
  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => {
    const c = value ?? store;
    const m = L.map(el.current!).setView(
      c ? [c.lat, c.lng] : [22.9, 79],
      c ? 14 : 5,
    );
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "© OpenStreetMap contributors",
    }).addTo(m);
    m.on("click", (e) => cb.current(e.latlng.lat, e.latlng.lng));
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
      layers.current = { store: [] };
    };
  }, []);

  useEffect(() => {
    // store marker and delivery circle
    const m = map.current;
    if (!m) return;
    layers.current.store.forEach((l) => l.remove());
    layers.current.store = [];
    if (store) {
      const circle = L.circle([store.lat, store.lng], {
        radius: Math.max(radiusKm, 0.05) * 1000,
        color: "#16a34a",
        weight: 2,
        fillOpacity: 0.08,
      }).addTo(m);
      const dot = L.circleMarker([store.lat, store.lng], {
        radius: 7,
        color: "#166534",
        fillColor: "#16a34a",
        fillOpacity: 1,
      }).addTo(m);
      layers.current.store = [circle, dot];
      if (!valueRef.current)
        m.fitBounds(circle.getBounds(), { maxZoom: 17, padding: [20, 20] });
    }
  }, [store?.lat, store?.lng, radiusKm]);

  useEffect(() => {
    // selected pin
    const m = map.current;
    if (!m) return;
    layers.current.pin?.remove();
    layers.current.pin = undefined;
    if (value) {
      layers.current.pin = L.circleMarker([value.lat, value.lng], {
        radius: 9,
        color: "#b91c1c",
        fillColor: "#ef4444",
        fillOpacity: 1,
      }).addTo(m);
      if (!m.getBounds().contains([value.lat, value.lng]))
        m.panTo([value.lat, value.lng]);
    }
  }, [value?.lat, value?.lng]);

  useEffect(() => {
    // "use my location" / search result: zoom to the pin
    const v = valueRef.current;
    if (recenterKey > 0 && v && map.current)
      map.current.setView([v.lat, v.lng], 16);
  }, [recenterKey]);

  return (
    <div
      ref={el}
      style={{ height }}
      className="isolate z-0 w-full overflow-hidden rounded-xl border"
    />
  );
}
