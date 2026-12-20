import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { uuid } from "@/utils/uuid";

type Img = { id: string; url: string; sort_order: number };

export default function ImageManager({ productId }: { productId: string }) {
  const { t } = useTranslation("admin");
  const qc = useQueryClient();
  const key = ["product-images", productId];
  const [busy, setBusy] = useState(false);
  const { data = [] } = useQuery({
    queryKey: key,
    queryFn: async () =>
      ((
        await supabase
          .from("product_images")
          .select("*")
          .eq("product_id", productId)
          .order("sort_order")
      ).data as Img[]) ?? [],
  });

  const upload = async (files: FileList | null) => {
    if (!files) return;
    setBusy(true);
    let order = data.length;
    for (const f of Array.from(files)) {
      if (!f.type.startsWith("image/") || f.size > 2 * 1024 * 1024) continue;
      const ext = f.name.split(".").pop();
      const path = `${productId}/${uuid()}.${ext}`;
      const { error } = await supabase.storage
        .from("product-images")
        .upload(path, f);
      if (error) continue;
      const url = supabase.storage.from("product-images").getPublicUrl(path)
        .data.publicUrl;
      await supabase
        .from("product_images")
        .insert({ product_id: productId, url, sort_order: order++ });
    }
    setBusy(false);
    qc.invalidateQueries({ queryKey: key });
    qc.invalidateQueries({ queryKey: ["products"] });
  };

  const remove = async (img: Img) => {
    const path = img.url.split("/product-images/")[1];
    if (path) await supabase.storage.from("product-images").remove([path]);
    await supabase.from("product_images").delete().eq("id", img.id);
    qc.invalidateQueries({ queryKey: key });
    qc.invalidateQueries({ queryKey: ["products"] });
  };

  return (
    <div className="space-y-2">
      <h2 className="font-semibold">{t("images")}</h2>
      <div className="flex flex-wrap gap-3">
        {data.map((i) => (
          <div key={i.id} className="text-center">
            <img src={i.url} className="h-24 w-24 rounded object-cover" />
            <button
              type="button"
              onClick={() => remove(i)}
              className="text-sm text-red-600 underline"
            >
              {t("delete")}
            </button>
          </div>
        ))}
      </div>
      <input
        type="file"
        accept="image/*"
        multiple
        disabled={busy}
        onChange={(e) => upload(e.target.files)}
      />
      <p className="text-xs text-gray-500">{t("upload")}</p>
    </div>
  );
}
