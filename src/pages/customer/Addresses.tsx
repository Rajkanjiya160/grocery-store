import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import LocationPicker from "@/components/LocationPicker";

type Addr = {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  line1: string;
  landmark: string | null;
  city: string | null;
  area: string | null;
  pincode: string | null;
  latitude: number | null;
  longitude: number | null;
  is_default: boolean;
};

export default function Addresses() {
  const { t } = useTranslation("customer");
  const { session, profile } = useAuth();
  const qc = useQueryClient();
  const base = {
    label: "Home",
    recipient: profile?.full_name ?? "",
    phone: profile?.phone ?? "",
    line1: "",
    landmark: "",
  };
  const [f, setF] = useState(base);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [msg, setMsg] = useState("");

  // fill in the account's name and number once they are loaded, if the form is still untouched
  useEffect(() => {
    if (editId) return;
    setF((cur) =>
      cur.recipient === "" && cur.phone === ""
        ? {
            ...cur,
            recipient: profile?.full_name ?? "",
            phone: profile?.phone ?? "",
          }
        : cur,
    );
  }, [profile?.full_name, profile?.phone, editId]);

  const { data = [] } = useQuery({
    queryKey: ["addresses", session?.user.id],
    enabled: !!session,
    queryFn: async () =>
      ((
        await supabase
          .from("addresses")
          .select("*")
          .eq("user_id", session!.user.id)
          .order("created_at")
      ).data as Addr[]) ?? [],
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["addresses"] });
  const box = "rounded-lg border px-3 py-2";
  const set =
    (k: keyof typeof base) => (e: React.ChangeEvent<HTMLInputElement>) =>
      setF({ ...f, [k]: e.target.value });
  const reset = () => {
    setF(base);
    setPos(null);
    setEditId(null);
  };

  const save = async () => {
    if (
      !f.recipient.trim() ||
      !/^[6-9]\d{9}$/.test(f.phone.trim()) ||
      !f.line1.trim()
    )
      return setMsg("saveFailed");
    const row = {
      label: f.label.trim() || "Home",
      recipient: f.recipient.trim(),
      phone: f.phone.trim(),
      line1: f.line1.trim(),
      landmark: f.landmark.trim() || null,
      latitude: pos?.lat ?? null,
      longitude: pos?.lng ?? null,
    };
    const { error } = editId
      ? await supabase.from("addresses").update(row).eq("id", editId)
      : await supabase
          .from("addresses")
          .insert({ ...row, is_default: data.length === 0 });
    setMsg(error ? "saveFailed" : "saved");
    if (!error) {
      reset();
      refresh();
    }
  };

  const makeDefault = async (id: string) => {
    await supabase
      .from("addresses")
      .update({ is_default: false })
      .eq("user_id", session!.user.id);
    await supabase.from("addresses").update({ is_default: true }).eq("id", id);
    refresh();
  };

  const del = async (a: Addr) => {
    if (!confirm(t("deleteConfirm"))) return;
    const { error } = await supabase.from("addresses").delete().eq("id", a.id);
    setMsg(error ? "saveFailed" : "deleted");
    if (!error && a.is_default) {
      const next = data.find((x) => x.id !== a.id);
      if (next)
        await supabase
          .from("addresses")
          .update({ is_default: true })
          .eq("id", next.id);
    }
    if (editId === a.id) reset();
    refresh();
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-xl font-semibold">{t("addresses")}</h1>
      {data.length === 0 && <p className="text-gray-500">{t("noAddresses")}</p>}
      <ul className="space-y-3">
        {data.map((a) => (
          <li
            key={a.id}
            className="rounded-2xl bg-white p-3 text-sm shadow-sm ring-1 ring-black/5"
          >
            <p className="font-medium">
              {a.label}{" "}
              {a.is_default && (
                <span className="ml-2 rounded-full bg-green-100 px-2 text-xs text-green-800">
                  {t("default")}
                </span>
              )}
            </p>
            <p>
              {a.recipient} · {a.phone}
            </p>
            <p className="text-gray-600">
              {[a.line1, a.landmark, a.area, a.city, a.pincode]
                .filter(Boolean)
                .join(", ")}
            </p>
            <div className="mt-2 flex gap-4">
              <button
                className="underline"
                onClick={() => {
                  setEditId(a.id);
                  setF({
                    label: a.label,
                    recipient: a.recipient,
                    phone: a.phone,
                    line1: a.line1,
                    landmark: a.landmark ?? "",
                  });
                  setPos(
                    a.latitude != null && a.longitude != null
                      ? { lat: a.latitude, lng: a.longitude }
                      : null,
                  );
                }}
              >
                {t("edit")}
              </button>
              {!a.is_default && (
                <button className="underline" onClick={() => makeDefault(a.id)}>
                  {t("setDefault")}
                </button>
              )}
              <button className="text-red-600 underline" onClick={() => del(a)}>
                {t("delete")}
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div className="space-y-2 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5">
        <h2 className="font-medium">{editId ? t("edit") : t("addAddress")}</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <input
            className={box}
            placeholder={t("addressLabel")}
            value={f.label}
            onChange={set("label")}
          />
          <input
            className={box}
            placeholder={t("recipient")}
            value={f.recipient}
            onChange={set("recipient")}
          />
          <input
            className={box}
            placeholder={t("phone")}
            inputMode="numeric"
            maxLength={10}
            value={f.phone}
            onChange={set("phone")}
          />
          <input
            className={box}
            placeholder={t("landmark")}
            value={f.landmark}
            onChange={set("landmark")}
          />
          <input
            className={`${box} sm:col-span-2`}
            placeholder={t("line1")}
            value={f.line1}
            onChange={set("line1")}
          />
        </div>
        <LocationPicker
          value={pos}
          onChange={(lat, lng) => setPos({ lat, lng })}
        />
        {msg && <p className="text-sm">{t(msg)}</p>}
        <div className="flex gap-3">
          <button
            onClick={save}
            className="rounded-full bg-green-600 px-6 py-2 text-white"
          >
            {t("saveAddress")}
          </button>
          {editId && (
            <button className="underline" onClick={reset}>
              {t("cancel")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
