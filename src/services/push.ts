import { supabase } from "@/lib/supabase";

const PUB = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
export const pushConfigured = !!PUB;

const toKey = (s: string) => {
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

export const pushSupported = () =>
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;
export const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as any).standalone === true;
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

export async function currentSubscription() {
  const reg = await navigator.serviceWorker.getRegistration();
  return reg ? reg.pushManager.getSubscription() : null;
}

export async function enablePush(): Promise<string> {
  if (!pushSupported()) return "unsupported";
  if (!PUB) return "nokey";
  if ((await Notification.requestPermission()) !== "granted") return "denied";
  try {
    const reg = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<never>((_, rej) =>
        setTimeout(
          () =>
            rej(
              new Error(
                "Service worker is not ready. Check that /sw.js opens in the browser.",
              ),
            ),
          8000,
        ),
      ),
    ]);
    let sub = await reg.pushManager.getSubscription();
    if (!sub)
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: toKey(PUB) as unknown as BufferSource,
      });
    const j = sub.toJSON();
    const { error } = await supabase.rpc("save_push_subscription", {
      p_endpoint: j.endpoint,
      p_p256dh: j.keys?.p256dh,
      p_auth: j.keys?.auth,
      p_ua: navigator.userAgent,
    });
    if (error) return `error:Saving failed: ${error.message}`;
    return "ok";
  } catch (e: any) {
    return `error:${e?.name ?? ""} ${e?.message ?? e}`;
  }
}

export async function disablePush() {
  try {
    const sub = await currentSubscription();
    if (!sub) return;
    await supabase.rpc("remove_push_subscription", {
      p_endpoint: sub.endpoint,
    });
    await sub.unsubscribe();
  } catch {
    /* ignore */
  }
}

// used on logout: this phone stops receiving the previous person's alerts
export async function removeDeviceFromServer() {
  try {
    if (!pushSupported()) return;
    const sub = await currentSubscription();
    if (sub)
      await supabase.rpc("remove_push_subscription", {
        p_endpoint: sub.endpoint,
      });
  } catch {
    /* ignore */
  }
}

// If this browser already allowed notifications, attach its subscription to the account that is logged in now
export async function syncDeviceToUser() {
  try {
    if (
      !pushSupported() ||
      !pushConfigured ||
      Notification.permission !== "granted"
    )
      return;
    const sub = await currentSubscription();
    if (!sub) return;
    const j = sub.toJSON();
    await supabase.rpc("save_push_subscription", {
      p_endpoint: j.endpoint,
      p_p256dh: j.keys?.p256dh,
      p_auth: j.keys?.auth,
      p_ua: navigator.userAgent,
    });
  } catch {
    /* ignore */
  }
}
