import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";

type Sup = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  is_active: boolean;
};
const empty = { name: "", phone: "", email: "", address: "", notes: "" };

export default function Suppliers() {
  const { t } = useTranslation("admin");
  const qc = useQueryClient();
  const [editId, setEditId] = useState<string | null>(null);
  const [f, setF] = useState(empty);
  const [msg, setMsg] = useState("");
  const { data = [] } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () =>
      ((await supabase.from("suppliers").select("*").order("name"))
        .data as Sup[]) ?? [],
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["suppliers"] });
  const box = "rounded-lg border px-3 py-2";

  const save = async () => {
    if (!f.name.trim()) return;
    const row = {
      name: f.name.trim(),
      phone: f.phone || null,
      email: f.email || null,
      address: f.address || null,
      notes: f.notes || null,
    };
    const { error } = editId
      ? await supabase.from("suppliers").update(row).eq("id", editId)
      : await supabase.from("suppliers").insert(row);
    setMsg(error ? "saveFailed" : "saved");
    if (!error) {
      setF(empty);
      setEditId(null);
      refresh();
    }
  };
  const toggle = async (s: Sup) => {
    await supabase
      .from("suppliers")
      .update({ is_active: !s.is_active })
      .eq("id", s.id);
    refresh();
  };
  const del = async (s: Sup) => {
    if (!confirm(t("deleteConfirm"))) return;
    const { error } = await supabase.from("suppliers").delete().eq("id", s.id);
    setMsg(
      error ? (error.code === "23503" ? "inUse" : "saveFailed") : "deleted",
    );
    refresh();
  };

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-xl font-semibold">{t("suppliers")}</h1>
      <div className="grid gap-2 sm:grid-cols-2">
        <input
          className={box}
          placeholder={t("name")}
          value={f.name}
          onChange={(e) => setF({ ...f, name: e.target.value })}
        />
        <input
          className={box}
          placeholder={t("phone")}
          value={f.phone}
          onChange={(e) => setF({ ...f, phone: e.target.value })}
        />
        <input
          className={box}
          placeholder={t("emailShort")}
          value={f.email}
          onChange={(e) => setF({ ...f, email: e.target.value })}
        />
        <input
          className={box}
          placeholder={t("address")}
          value={f.address}
          onChange={(e) => setF({ ...f, address: e.target.value })}
        />
        <input
          className={`${box} sm:col-span-2`}
          placeholder={t("notes")}
          value={f.notes}
          onChange={(e) => setF({ ...f, notes: e.target.value })}
        />
      </div>
      <div className="flex gap-3">
        <button
          onClick={save}
          className="rounded-lg bg-green-600 px-4 py-2 text-white"
        >
          {t("save")}
        </button>
        {editId && (
          <button
            className="underline"
            onClick={() => {
              setEditId(null);
              setF(empty);
            }}
          >
            {t("cancel")}
          </button>
        )}
      </div>
      {msg && <p className="text-sm">{t(msg)}</p>}
      {data.length === 0 && <p>{t("noItems")}</p>}
      <ul className="divide-y rounded-lg border">
        {data.map((s) => (
          <li
            key={s.id}
            className="flex flex-wrap items-center justify-between gap-2 p-3"
          >
            <span className={s.is_active ? "" : "text-gray-400 line-through"}>
              {s.name} {s.phone && `· ${s.phone}`}
            </span>
            <span className="flex gap-3 text-sm">
              <button
                className="underline"
                onClick={() => {
                  setEditId(s.id);
                  setF({
                    name: s.name,
                    phone: s.phone ?? "",
                    email: s.email ?? "",
                    address: s.address ?? "",
                    notes: s.notes ?? "",
                  });
                }}
              >
                {t("edit")}
              </button>
              <button className="underline" onClick={() => toggle(s)}>
                {s.is_active ? t("active") : t("inactive")}
              </button>
              <button className="text-red-600 underline" onClick={() => del(s)}>
                {t("delete")}
              </button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
