import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { loc } from "@/utils/localized";
import { uuid } from "@/utils/uuid";
import { compressImage } from "@/utils/image";

type Img = {
  id: string;
  url: string;
  sort_order: number;
  variant_id: string | null;
  thumb_url: string;
};
type V = { id: string; label: string; label_gu: string | null };

export default function ImageManager({
  productId,
  variants,
}: {
  productId: string;
  variants: V[];
}) {
  const { t, i18n } = useTranslation("admin");
  const qc = useQueryClient();
  const lang = i18n.language;
  const key = ["product-images", productId];
  const [target, setTarget] = useState(""); // '' = all sizes
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const { data = [] } = useQuery({
    queryKey: key,
    queryFn: async () =>
      ((
        await supabase
          .from("product_images")
          .select("id,url,sort_order,variant_id")
          .eq("product_id", productId)
          .order("sort_order")
      ).data as Img[]) ?? [],
  });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: key });
    qc.invalidateQueries({ queryKey: ["products"] });
  };

  const upload = async (files: FileList | null) => {
    if (!files) return;
    setBusy(true);
    setMsg("");
    let order = data.filter((i) => (i.variant_id ?? "") === target).length;
    const ext = (f: File) => f.name.split(".").pop() || "jpg";
    for (const original of Array.from(files)) {
      if (
        !original.type.startsWith("image/") ||
        original.size > 15 * 1024 * 1024
      ) {
        setMsg("saveFailed");
        continue;
      }
      const [full, small] = await Promise.all([
        compressImage(original, 1600, 0.85),
        compressImage(original, 400, 0.7),
      ]);
      const base = `${productId}/${uuid()}`;
      const up = (path: string, f: File) =>
        supabase.storage
          .from("product-images")
          .upload(path, f, { cacheControl: "31536000" });
      const [a, b] = await Promise.all([
        up(`${base}.${ext(full)}`, full),
        up(`${base}-t.${ext(small)}`, small),
      ]);
      if (a.error) {
        setMsg("saveFailed");
        continue;
      }
      const pub = (path: string) =>
        supabase.storage.from("product-images").getPublicUrl(path).data
          .publicUrl;
      await supabase.from("product_images").insert({
        product_id: productId,
        url: pub(`${base}.${ext(full)}`),
        thumb_url: b.error ? null : pub(`${base}-t.${ext(small)}`),
        sort_order: order++,
        variant_id: target || null,
      });
    }
    setBusy(false);
    refresh();
  };

  const remove = async (img: Img) => {
    if (!confirm(t("deleteConfirm"))) return;
    const paths = [img.url, img.thumb_url]
      .filter(Boolean)
      .map((u) => (u as string).split("/product-images/")[1])
      .filter(Boolean);
    if (paths.length)
      await supabase.storage.from("product-images").remove(paths);
    await supabase.from("product_images").delete().eq("id", img.id);
    refresh();
  };

  const groups = [
    { id: "", title: t("imagesAll") },
    ...variants.map((v) => ({
      id: v.id,
      title: loc(lang, v.label, v.label_gu),
    })),
  ];

  return (
    <div className="space-y-4 rounded-2xl border bg-white p-4">
      <h2 className="font-semibold">{t("images")}</h2>
      <p className="text-sm text-gray-600">{t("imagesHint")}</p>

      {groups.map((g) => {
        const imgs = data.filter((i) => (i.variant_id ?? "") === g.id);
        return (
          <div key={g.id || "all"} className="space-y-2">
            <p className="text-sm font-medium">{g.title}</p>
            {imgs.length === 0 ? (
              <p className="text-xs text-gray-500">
                {g.id ? t("sizeNoPhoto") : t("noItems")}
              </p>
            ) : (
              <div className="flex flex-wrap gap-3">
                {imgs.map((i) => (
                  <div key={i.id} className="text-center">
                    <img
                      src={i.thumb_url ?? i.url}
                      alt=""
                      className="h-24 w-24 rounded-lg border object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => remove(i)}
                      className="mt-1 text-sm text-red-600 underline"
                    >
                      {t("delete")}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}

      <div className="space-y-2 border-t pt-3">
        <label className="block text-sm font-medium">
          {t("appliesTo")}
          <select
            className="mt-1 w-full rounded-lg border px-3 py-2 font-normal"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
          >
            {groups.map((g) => (
              <option key={g.id || "all"} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        </label>
        <input
          type="file"
          accept="image/*"
          multiple
          disabled={busy}
          onChange={(e) => {
            upload(e.target.files);
            e.target.value = "";
          }}
        />
        <p className="text-xs text-gray-500">{t("upload")}</p>
        {msg && <p className="text-sm text-red-600">{t(msg)}</p>}
      </div>
    </div>
  );
}
