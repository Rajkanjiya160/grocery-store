export type Notif = {
  id: string;
  type: string;
  params: Record<string, any>;
  order_id: string | null;
  is_read: boolean;
  created_at: string;
};

export function notifText(n: Notif, t: any, lang: string) {
  const p: Record<string, any> = { ...n.params };
  p.order = p.order_number;
  p.total = p.total ?? p.new_total;
  if (lang.startsWith("gu")) {
    if (p.product_gu) p.product = p.product_gu;
    if (p.label_gu) p.label = p.label_gu;
  }
  if (p.status) p.status = t(`orders:status.${p.status}`);
  const key = `notifications:type.${n.type}`;
  const title: string = t(`${key}.title`, { ...p, defaultValue: n.type });
  let body: string = t(`${key}.body`, { ...p, defaultValue: "" });
  const extra = n.type === "order_status" ? p.reason : p.note;
  if (extra) body = body ? `${body} (${extra})` : String(extra);
  return { title, body };
}

export function notifLink(n: Notif, boss = true): string | null {
  if (
    ["new_order", "customer_arrived", "mod_request", "cancel_request"].includes(
      n.type,
    ) &&
    n.order_id
  )
    return boss ? `/admin/orders/${n.order_id}` : null;
  if (["low_stock", "out_of_stock"].includes(n.type)) return "/admin/inventory";
  if (n.type === "new_customer") return null;
  if (n.type === "delivery_assigned" && n.order_id)
    return `/delivery/orders/${n.order_id}`;
  return n.order_id ? `/orders/${n.order_id}` : null;
}
