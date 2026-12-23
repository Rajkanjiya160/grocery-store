import { useEffect, useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { productSchema, type ProductForm as FormT } from "@/services/catalog";
import { supabase } from "@/lib/supabase";
import { loc } from "@/utils/localized";
import Field from "@/components/Field";
import ImageManager from "@/components/ImageManager";

const newVariant = {
  label: "",
  label_gu: "",
  unit: "pcs",
  sku: "",
  selling_price: 0,
  purchase_price: 0,
  min_stock: 0,
  is_active: true,
  opening_stock: 0,
};
const box = "w-full rounded-lg border px-3 py-2";

export default function ProductFormPage() {
  const { id } = useParams();
  const isNew = !id;
  const nav = useNavigate();
  const qc = useQueryClient();
  const { t, i18n } = useTranslation("admin");
  const [msg, setMsg] = useState("");

  const {
    register,
    control,
    handleSubmit,
    reset,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<FormT>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      is_featured: false,
      is_active: true,
      variants: [newVariant],
    },
  });
  const { fields, append, remove } = useFieldArray({
    control,
    name: "variants",
  });

  const { data: cats = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () =>
      (
        await supabase
          .from("categories")
          .select("id,name,name_gu")
          .order("sort_order")
      ).data ?? [],
  });

  const { data: product } = useQuery({
    queryKey: ["product", id],
    enabled: !isNew,
    queryFn: async () =>
      (
        await supabase
          .from("products")
          .select("*, product_variants(*, inventory(*))")
          .eq("id", id!)
          .single()
      ).data as any,
  });

  useEffect(() => {
    if (!product) return;
    reset({
      name: product.name,
      name_gu: product.name_gu ?? "",
      description: product.description ?? "",
      description_gu: product.description_gu ?? "",
      category_id: product.category_id ?? "",
      is_featured: product.is_featured,
      is_active: product.is_active,
      variants: product.product_variants.map((v: any) => {
        const inv = Array.isArray(v.inventory) ? v.inventory[0] : v.inventory;
        return {
          id: v.id,
          label: v.label,
          label_gu: v.label_gu ?? "",
          unit: v.unit,
          sku: v.sku ?? "",
          selling_price: Number(v.selling_price),
          purchase_price: Number(inv?.purchase_price ?? 0),
          min_stock: Number(inv?.min_stock ?? 0),
          is_active: v.is_active,
          opening_stock: 0,
        };
      }),
    });
  }, [product, reset]);

  const onSubmit = async (d: FormT) => {
    setMsg("");
    const base = {
      name: d.name.trim(),
      name_gu: d.name_gu || null,
      description: d.description || null,
      description_gu: d.description_gu || null,
      category_id: d.category_id || null,
      is_featured: d.is_featured,
      is_active: d.is_active,
    };
    const { data: p, error } = isNew
      ? await supabase.from("products").insert(base).select("id").single()
      : await supabase
          .from("products")
          .update(base)
          .eq("id", id!)
          .select("id")
          .single();
    if (error || !p) return setMsg("saveFailed");

    for (const v of d.variants) {
      const row = {
        product_id: p.id,
        label: v.label.trim(),
        label_gu: v.label_gu || null,
        unit: v.unit,
        sku: v.sku || null,
        selling_price: v.selling_price,
        is_active: v.is_active,
      };
      const { data: vr, error: ve } = v.id
        ? await supabase
            .from("product_variants")
            .update(row)
            .eq("id", v.id)
            .select("id")
            .single()
        : await supabase
            .from("product_variants")
            .insert(row)
            .select("id")
            .single();
      if (ve || !vr) return setMsg("saveFailed");
      if (!v.id && v.opening_stock > 0) {
        await supabase.rpc("adjust_stock", {
          p_variant: vr.id,
          p_change: v.opening_stock,
          p_type: "ADJUSTMENT",
          p_note: "Opening stock",
        });
      }
      await supabase
        .from("inventory")
        .update({ purchase_price: v.purchase_price, min_stock: v.min_stock })
        .eq("variant_id", vr.id);
    }
    qc.invalidateQueries({ queryKey: ["products"] });
    qc.invalidateQueries({ queryKey: ["product", id] });
    if (isNew) nav(`/admin/products/${p.id}`, { replace: true });
    else {
      setMsg("saved");
    }
  };

  const delProduct = async () => {
    if (!confirm(t("deleteConfirm"))) return;
    const { data: imgs } = await supabase
      .from("product_images")
      .select("url")
      .eq("product_id", id!);
    const paths = (imgs ?? [])
      .map((i) => i.url.split("/product-images/")[1])
      .filter(Boolean);
    const { error } = await supabase.from("products").delete().eq("id", id!);
    if (error) return setMsg(error.code === "23503" ? "inUse" : "saveFailed");
    if (paths.length)
      await supabase.storage.from("product-images").remove(paths);
    qc.invalidateQueries({ queryKey: ["products"] });
    nav("/admin/products");
  };

  const delVariant = async (i: number) => {
    const vid = getValues(`variants.${i}.id`);
    if (vid) {
      if (!confirm(t("deleteConfirm"))) return;
      const { error } = await supabase
        .from("product_variants")
        .delete()
        .eq("id", vid);
      if (error) return setMsg(error.code === "23503" ? "inUse" : "saveFailed");
    }
    remove(i);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-xl font-semibold">
        {isNew ? t("addNew") : t("edit")}
      </h1>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label={t("name")}
            {...register("name")}
            error={errors.name?.message}
          />
          <Field label={t("nameGu")} {...register("name_gu")} />
          <label className="block text-sm font-medium">
            {t("description")}
            <textarea
              className={`${box} mt-1`}
              rows={3}
              {...register("description")}
            />
          </label>
          <label className="block text-sm font-medium">
            {t("descriptionGu")}
            <textarea
              className={`${box} mt-1`}
              rows={3}
              {...register("description_gu")}
            />
          </label>
          <label className="block text-sm font-medium">
            {t("category")}
            <select className={`${box} mt-1`} {...register("category_id")}>
              <option value="">{t("none")}</option>
              {cats.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {loc(i18n.language, c.name, c.name_gu)}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end gap-4 pb-2 text-sm">
            <label>
              <input type="checkbox" {...register("is_featured")} />{" "}
              {t("featured")}
            </label>
            <label>
              <input type="checkbox" {...register("is_active")} /> {t("active")}
            </label>
          </div>
        </div>

        <h2 className="font-semibold">{t("variants")}</h2>
        {fields.map((f, i) => (
          <div
            key={f.id}
            className="grid gap-2 rounded-lg border p-3 sm:grid-cols-3"
          >
            <Field
              label={t("label")}
              {...register(`variants.${i}.label`)}
              error={errors.variants?.[i]?.label?.message}
            />
            <Field
              label={t("labelGu")}
              {...register(`variants.${i}.label_gu`)}
            />
            <label className="block text-sm font-medium">
              {t("unit")}
              <select
                className={`${box} mt-1`}
                {...register(`variants.${i}.unit`)}
              >
                {["pcs", "kg", "g", "l", "ml", "pack"].map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            </label>
            <Field
              label={t("sellingPrice")}
              type="number"
              step="0.01"
              {...register(`variants.${i}.selling_price`, {
                valueAsNumber: true,
              })}
            />
            <Field
              label={t("purchasePrice")}
              type="number"
              step="0.01"
              {...register(`variants.${i}.purchase_price`, {
                valueAsNumber: true,
              })}
            />
            <Field
              label={t("minStock")}
              type="number"
              step="0.001"
              {...register(`variants.${i}.min_stock`, { valueAsNumber: true })}
            />
            {!f.id && (
              <Field
                label={t("openingStock")}
                type="number"
                step="0.001"
                {...register(`variants.${i}.opening_stock`, {
                  valueAsNumber: true,
                })}
              />
            )}
            <Field label={t("sku")} {...register(`variants.${i}.sku`)} />
            <label className="flex items-end gap-2 pb-2 text-sm">
              <input type="checkbox" {...register(`variants.${i}.is_active`)} />{" "}
              {t("active")}
            </label>
            {fields.length > 1 && (
              <button
                type="button"
                onClick={() => delVariant(i)}
                className="text-left text-sm text-red-600 underline"
              >
                {t("remove")}
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={() => append(newVariant)}
          className="underline"
        >
          + {t("addVariant")}
        </button>

        {msg && <p className="text-sm">{t(msg)}</p>}
        <button
          disabled={isSubmitting}
          className="rounded-lg bg-green-600 px-6 py-2 text-white disabled:opacity-50"
        >
          {t("save")}
        </button>

        {!isNew && (
          <button
            type="button"
            onClick={delProduct}
            className="ml-4 text-red-600 underline"
          >
            {t("deleteProduct")}
          </button>
        )}
      </form>

      {isNew ? (
        <p className="text-sm text-gray-500">{t("saveFirst")}</p>
      ) : (
        <ImageManager productId={id!} />
      )}
    </div>
  );
}

// saved variants carry an id and cannot be removed (turn them off with "Active" instead)
// const watchId = (f: any) => Boolean(f.id && f.id.length > 20 && f.vid);
