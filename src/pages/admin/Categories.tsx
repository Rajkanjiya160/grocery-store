import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { loc } from "@/utils/localized";

type Cat = {
  id: string;
  name: string;
  name_gu: string | null;
  sort_order: number;
  is_active: boolean;
};
const empty = { name: "", name_gu: "", sort_order: 0 };

export default function Categories() {
  const { t, i18n } = useTranslation("admin");
  const qc = useQueryClient();
  const [editId, setEditId] = useState<string | null>(null);
  const [f, setF] = useState(empty);
  const [msg, setMsg] = useState("");

  const { data = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () =>
      ((
        await supabase
          .from("categories")
          .select("*")
          .order("sort_order")
          .order("name")
      ).data as Cat[]) ?? [],
  });

  const save = async () => {
    if (!f.name.trim()) return;
    const row = {
      name: f.name.trim(),
      name_gu: f.name_gu || null,
      sort_order: Number(f.sort_order) || 0,
    };
    const { error } = editId
      ? await supabase.from("categories").update(row).eq("id", editId)
      : await supabase.from("categories").insert(row);
    setMsg(error ? "saveFailed" : "saved");
    if (!error) {
      setF(empty);
      setEditId(null);
      qc.invalidateQueries({ queryKey: ["categories"] });
    }
  };

  const toggle = async (c: Cat) => {
    await supabase
      .from("categories")
      .update({ is_active: !c.is_active })
      .eq("id", c.id);
    qc.invalidateQueries({ queryKey: ["categories"] });
  };

  const del = async (c: Cat) => {
    if (!confirm(t("deleteConfirm"))) return;
    const { error } = await supabase.from("categories").delete().eq("id", c.id);
    setMsg(
      error ? (error.code === "23503" ? "inUse" : "saveFailed") : "deleted",
    );
    qc.invalidateQueries({ queryKey: ["categories"] });
  };

  const input = "rounded-lg border px-3 py-2";
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-xl font-semibold">{t("categories")}</h1>
      <div className="flex flex-wrap gap-2">
        <input
          className={input}
          placeholder={t("name")}
          value={f.name}
          onChange={(e) => setF({ ...f, name: e.target.value })}
        />
        <input
          className={input}
          placeholder={t("nameGu")}
          value={f.name_gu}
          onChange={(e) => setF({ ...f, name_gu: e.target.value })}
        />
        <input
          className={`${input} w-24`}
          type="number"
          placeholder={t("sortOrder")}
          value={f.sort_order}
          onChange={(e) => setF({ ...f, sort_order: Number(e.target.value) })}
        />
        <button
          onClick={save}
          className="rounded-lg bg-green-600 px-4 py-2 text-white"
        >
          {t("save")}
        </button>
        {editId && (
          <button
            onClick={() => {
              setEditId(null);
              setF(empty);
            }}
            className="underline"
          >
            {t("cancel")}
          </button>
        )}
      </div>
      {msg && <p className="text-sm">{t(msg)}</p>}
      {data.length === 0 && <p>{t("noItems")}</p>}
      <ul className="divide-y rounded-lg border">
        {data.map((c) => (
          <li key={c.id} className="flex items-center justify-between p-3">
            <span className={c.is_active ? "" : "text-gray-400 line-through"}>
              {loc(i18n.language, c.name, c.name_gu)}
            </span>
            <span className="flex gap-3 text-sm">
              <button className="text-red-600 underline" onClick={() => del(c)}>
                {t("delete")}
              </button>
              <button
                className="underline"
                onClick={() => {
                  setEditId(c.id);
                  setF({
                    name: c.name,
                    name_gu: c.name_gu ?? "",
                    sort_order: c.sort_order,
                  });
                }}
              >
                {t("edit")}
              </button>
              <button className="underline" onClick={() => toggle(c)}>
                {c.is_active ? t("active") : t("inactive")}
              </button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
