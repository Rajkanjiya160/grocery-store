import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import {
  currentSubscription,
  disablePush,
  enablePush,
  isIOS,
  isStandalone,
  pushConfigured,
  pushSupported,
  syncDeviceToUser,
} from "@/services/push";

type State =
  | "loading"
  | "unsupported"
  | "ios"
  | "denied"
  | "on"
  | "off"
  | "nokey";

export default function PushToggle({ banner }: { banner?: boolean }) {
  const { t } = useTranslation("notifications");
  const { session } = useAuth();
  const [state, setState] = useState<State>("loading");
  const [msg, setMsg] = useState("");
  const [detail, setDetail] = useState("");

  const check = async () => {
    if (!pushSupported())
      return setState(isIOS() && !isStandalone() ? "ios" : "unsupported");
    if (!pushConfigured) return setState("nokey");
    if (Notification.permission === "denied") return setState("denied");
    const sub = await currentSubscription();
    if (!sub || Notification.permission !== "granted") return setState("off");
    const find = () =>
      supabase
        .from("push_subscriptions")
        .select("id")
        .eq("endpoint", sub.endpoint)
        .maybeSingle();
    let { data } = await find();
    if (!data) {
      await syncDeviceToUser();
      data = (await find()).data;
    }
    setState(data ? "on" : "off");
  };
  useEffect(() => {
    check();
  }, [session?.user.id]);

  const turnOn = async () => {
    setMsg("");
    setDetail("");
    const r = await enablePush();
    if (r.startsWith("error:")) {
      setMsg("pushError");
      setDetail(r.slice(6));
    } else if (r !== "ok")
      setMsg(
        r === "denied"
          ? "pushDenied"
          : r === "unsupported"
            ? "pushUnsupported"
            : "pushNoKey",
      );
    check();
  };
  const turnOff = async () => {
    await disablePush();
    check();
  };

  if (!session || state === "loading") return null;
  if (banner && !["off", "ios"].includes(state)) return null;

  return (
    <div
      className={`rounded-2xl border p-3 text-sm ${banner ? "border-yellow-300 bg-yellow-50" : "bg-white"}`}
    >
      <p className="font-medium">{t("pushTitle")}</p>
      {state === "on" && <p className="text-green-700">{t("pushOn")}</p>}
      {state === "off" && <p>{t("pushOff")}</p>}
      {state === "denied" && <p className="text-red-600">{t("pushDenied")}</p>}
      {state === "unsupported" && <p>{t("pushUnsupported")}</p>}
      {state === "ios" && <p>{t("pushIOS")}</p>}
      {state === "nokey" && <p className="text-red-600">{t("pushNoKey")}</p>}
      {msg && <p className="text-red-600">{t(msg)}</p>}
      {detail && <p className="break-all text-xs text-gray-600">{detail}</p>}
      <div className="mt-2">
        {state === "off" && (
          <button
            onClick={turnOn}
            className="rounded-full bg-green-600 px-4 py-1.5 text-white"
          >
            {t("turnOn")}
          </button>
        )}
        {state === "on" && (
          <button onClick={turnOff} className="underline">
            {t("turnOff")}
          </button>
        )}
      </div>
    </div>
  );
}
