export type Variant = {
  id: string;
  label: string;
  label_gu: string | null;
  unit: string;
  selling_price: number;
  mrp: number | null;
};

export type Product = {
  id: string;
  name: string;
  name_gu: string | null;
  description: string | null;
  description_gu: string | null;
  category_id: string | null;
  is_featured: boolean;
  created_at: string;
  categories: { name: string; name_gu: string | null } | null;
  product_variants: Variant[];
  product_images: { url: string; sort_order: number }[];
};

export const PRODUCT_SELECT =
  "id,name,name_gu,description,description_gu,category_id,is_featured,created_at,categories(name,name_gu)," +
  "product_variants(id,label,label_gu,unit,selling_price,mrp,is_active),product_images(url,sort_order)";

// keep only active sizes, sort images, hide products with nothing to sell
export const prep = (rows: any[]): Product[] =>
  rows
    .map((p) => ({
      ...p,
      product_variants: (p.product_variants ?? [])
        .filter((v: any) => v.is_active)
        .map((v: any) => ({
          ...v,
          selling_price: Number(v.selling_price),
          mrp: v.mrp != null ? Number(v.mrp) : null,
        }))
        .sort((a: Variant, b: Variant) => a.selling_price - b.selling_price),
      product_images: [...(p.product_images ?? [])].sort(
        (a, b) => a.sort_order - b.sort_order,
      ),
    }))
    .filter((p) => p.product_variants.length > 0);

// the discount is shown only when the MRP is higher than the selling price
export const discountPct = (mrp: number | null | undefined, price: number) =>
  mrp && mrp > price ? Math.round((1 - price / mrp) * 100) : 0;
