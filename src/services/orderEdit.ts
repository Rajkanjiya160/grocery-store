export type Picked = {
  variantId: string;
  name: string;
  nameGu: string | null;
  label: string;
  labelGu: string | null;
  unit: string;
  price: number;
};
export type EditRow = {
  key: string;
  orderItemId: string;
  name: string;
  nameGu: string | null;
  label: string;
  labelGu: string | null;
  origQty: number;
  origPrice: number;
  qty: number;
  price: number;
  removed: boolean;
  repl?: Picked;
};
export type AddRow = { key: string; pick: Picked; qty: number; price: number };

// Turns the editor state into the change list the server functions understand.
export function buildChanges(rows: EditRow[], adds: AddRow[], admin: boolean) {
  const out: any[] = [];
  for (const r of rows) {
    if (r.removed) {
      out.push({ action: "REMOVE", order_item_id: r.orderItemId });
      continue;
    }
    if (r.repl) {
      out.push({
        action: "REPLACE",
        order_item_id: r.orderItemId,
        variant_id: r.repl.variantId,
        quantity: r.qty,
        ...(admin ? { unit_price: r.price } : {}),
      });
      continue;
    }
    if (r.qty !== r.origQty)
      out.push({
        action: "SET_QTY",
        order_item_id: r.orderItemId,
        quantity: r.qty,
      });
    if (admin && r.price !== r.origPrice)
      out.push({
        action: "SET_PRICE",
        order_item_id: r.orderItemId,
        unit_price: r.price,
      });
  }
  for (const a of adds)
    out.push({
      action: "ADD",
      variant_id: a.pick.variantId,
      quantity: a.qty,
      ...(admin ? { unit_price: a.price } : {}),
    });
  return out;
}
