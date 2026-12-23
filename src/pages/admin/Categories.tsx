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
type FormValues = { name: string; name_gu: string; sort_order: number };
const empty: FormValues = { name: "", name_gu: "", sort_order: 0 };

function CategoryForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: FormValues;
  onSave: (f: FormValues) => Promise<unknown>;
  onCancel?: () => void;
}) {
  const { t } = useTranslation("admin");
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const input = "w-full rounded-lg border px-3 py-2 text-sm";
  const go = async () => {
    if (!f.name.trim() || busy) return;
    setBusy(true);
    await onSave(f);
    setBusy(false);
  };
  return (
    <div className="grid gap-3 sm:grid-cols-[1fr_1fr_6rem]">
      <label className="text-xs font-medium">
        {t("name")}
        <input
          className={`${input} mt-1 font-normal`}
          value={f.name}
          onChange={(e) => setF({ ...f, name: e.target.value })}
        />
      </label>
      <label className="text-xs font-medium">
        {t("nameGu")}
        <input
          className={`${input} mt-1 font-normal`}
          value={f.name_gu}
          onChange={(e) => setF({ ...f, name_gu: e.target.value })}
        />
      </label>
      <label className="text-xs font-medium">
        {t("sortOrder")}
        <input
          type="number"
          className={`${input} mt-1 font-normal`}
          value={f.sort_order}
          onChange={(e) => setF({ ...f, sort_order: Number(e.target.value) })}
        />
      </label>
      <div className="flex items-center gap-3 sm:col-span-3">
        <button
          onClick={go}
          disabled={busy || !f.name.trim()}
          className="rounded-xl bg-green-600 px-6 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {t("save")}
        </button>
        {onCancel && (
          <button onClick={onCancel} className="text-sm underline">
            {t("cancel")}
          </button>
        )}
      </div>
    </div>
  );
}

export default function Categories() {
  const { t, i18n } = useTranslation("admin");
  const qc = useQueryClient();
  const [editId, setEditId] = useState<string | null>(null);
  const [addKey, setAddKey] = useState(0);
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
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["categories"] });
    qc.invalidateQueries({ queryKey: ["category-options"] });
    qc.invalidateQueries({ queryKey: ["shop-cats"] });
  };

  const save = async (f: FormValues, id?: string) => {
    const row = {
      name: f.name.trim(),
      name_gu: f.name_gu.trim() || null,
      sort_order: Number(f.sort_order) || 0,
    };
    const { error } = id
      ? await supabase.from("categories").update(row).eq("id", id)
      : await supabase.from("categories").insert(row);
    setMsg(error ? "saveFailed" : "saved");
    if (!error) {
      if (id) setEditId(null);
      else setAddKey((k) => k + 1);
      refresh();
    }
  };
  const toggle = async (c: Cat) => {
    await supabase
      .from("categories")
      .update({ is_active: !c.is_active })
      .eq("id", c.id);
    refresh();
  };
  const del = async (c: Cat) => {
    if (!confirm(t("deleteConfirm"))) return;
    const { error } = await supabase.from("categories").delete().eq("id", c.id);
    setMsg(
      error ? (error.code === "23503" ? "inUse" : "saveFailed") : "deleted",
    );
    if (editId === c.id) setEditId(null);
    refresh();
  };

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-xl font-semibold">{t("categories")}</h1>

      <section className="rounded-2xl border bg-white p-4">
        <h2 className="mb-3 font-medium">{t("addNew")}</h2>
        <CategoryForm key={addKey} initial={empty} onSave={(f) => save(f)} />
      </section>

      {msg && (
        <p
          className={`text-sm ${msg === "saved" || msg === "deleted" ? "text-green-700" : "text-red-600"}`}
        >
          {t(msg)}
        </p>
      )}
      {data.length === 0 && <p className="text-gray-500">{t("noItems")}</p>}

      <ul className="divide-y rounded-2xl border bg-white">
        {data.map((c) => (
          <li key={c.id} className={editId === c.id ? "bg-green-50" : ""}>
            <div className="flex flex-wrap items-center justify-between gap-2 p-3">
              <span
                className={
                  c.is_active ? "font-medium" : "text-gray-400 line-through"
                }
              >
                {loc(i18n.language, c.name, c.name_gu)}
              </span>
              {!c.is_active && (
                <span className="ml-2 rounded-full bg-gray-200 px-2 py-0.5 text-xs">
                  {t("inactive")}
                </span>
              )}
              <span className="flex flex-wrap gap-2 text-sm">
                <button
                  className="rounded-full border px-3 py-1"
                  onClick={() => setEditId(editId === c.id ? null : c.id)}
                >
                  {t("edit")}
                </button>
                <button
                  className={`rounded-full border px-3 py-1 ${c.is_active ? "" : "border-green-300 text-green-700"}`}
                  onClick={() => toggle(c)}
                >
                  {c.is_active ? t("deactivate") : t("activate")}
                </button>
                <button
                  className="rounded-full border border-red-200 px-3 py-1 text-red-600"
                  onClick={() => del(c)}
                >
                  {t("delete")}
                </button>
              </span>
            </div>
            {editId === c.id && (
              <div className="border-t border-green-200 p-3">
                <CategoryForm
                  initial={{
                    name: c.name,
                    name_gu: c.name_gu ?? "",
                    sort_order: c.sort_order,
                  }}
                  onSave={(f) => save(f, c.id)}
                  onCancel={() => setEditId(null)}
                />
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
