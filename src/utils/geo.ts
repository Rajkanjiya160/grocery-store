export type Pt = { lat: number; lng: number };

const get = (opts: PositionOptions) =>
  new Promise<GeolocationPosition>((res, rej) =>
    navigator.geolocation.getCurrentPosition(res, rej, opts),
  );

// Throws an Error whose message is a translation key
export async function getPosition(): Promise<Pt> {
  if (!window.isSecureContext) throw new Error("common:geoInsecure");
  if (!navigator.geolocation) throw new Error("common:geoUnavailable");
  let p: GeolocationPosition;
  try {
    p = await get({ enableHighAccuracy: true, timeout: 8000, maximumAge: 0 });
  } catch (e: any) {
    if (e.code === 1) throw new Error("common:geoDenied");
    try {
      p = await get({
        enableHighAccuracy: false,
        timeout: 15000,
        maximumAge: 60000,
      }); // retry, less strict
    } catch (e2: any) {
      throw new Error(
        e2.code === 1
          ? "common:geoDenied"
          : e2.code === 3
            ? "common:geoTimeout"
            : "common:geoUnavailable",
      );
    }
  }
  return { lat: p.coords.latitude, lng: p.coords.longitude };
}
