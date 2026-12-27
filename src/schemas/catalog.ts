import { z } from "zod";

export const variantSchema = z.object({
  id: z.string().optional(),
  label: z.string().trim().min(1, "required"),
  label_gu: z.string().optional(),
  unit: z.string().min(1, "required"),
  sku: z.string().optional(),
  selling_price: z.number().min(0),
  mrp: z.number().min(0),
  purchase_price: z.number().min(0),
  min_stock: z.number().min(0),
  stock: z.number().min(0),
  orig_stock: z.number(),
  is_active: z.boolean(),
});

export const productSchema = z.object({
  name: z.string().trim().min(1, "required"),
  name_gu: z.string().optional(),
  description: z.string().optional(),
  description_gu: z.string().optional(),
  category_id: z.string().optional(),
  is_featured: z.boolean(),
  is_active: z.boolean(),
  variants: z.array(variantSchema).min(1),
});
export type ProductForm = z.infer<typeof productSchema>;
