import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { compressImage } from "@/utils/image";
import { uuid } from "@/utils/uuid";

export default function OptimizePhotosButton() {
  const { t } = useTranslation("admin");
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<number | null>(null);

  const run = async () => {
    setBusy(true);
    setDone(0);
    const { data } = await supabase
      .from("product_images")
      .select("id,url,product_id")
      .is("thumb_url", null);
    let n = 0;
    for (const row of data ?? []) {
      try {
        const blob = await (await fetch(row.url)).blob();
        const thumb = await compressImage(
          new File([blob], "photo.jpg", { type: blob.type || "image/jpeg" }),
          400,
          0.7,
        );
        const path = `${row.product_id}/${uuid()}-t.${thumb.name.split(".").pop() || "jpg"}`;
        const { error } = await supabase.storage
          .from("product-images")
          .upload(path, thumb, { cacheControl: "31536000" });
        if (error) continue;
        const thumbUrl = supabase.storage
          .from("product-images")
          .getPublicUrl(path).data.publicUrl;
        await supabase
          .from("product_images")
          .update({ thumb_url: thumbUrl })
          .eq("id", row.id);
        setDone(++n);
      } catch {
        /* skip this photo */
      }
    }
    setBusy(false);
    qc.invalidateQueries({ queryKey: ["products"] });
  };

  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <button
        type="button"
        onClick={run}
        disabled={busy}
        className="rounded-full border px-4 py-1.5 disabled:opacity-50"
      >
        {busy ? "..." : t("optimizePhotos")}
      </button>
      {done !== null && (
        <span className="text-gray-600">{t("optimizeDone", { n: done })}</span>
      )}
    </span>
  );
}
