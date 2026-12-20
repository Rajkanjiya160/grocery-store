import { orderError } from "@/services/orders";

const CODES = [
  "ASSIGNMENT_REQUIRED",
  "NOT_DELIVERY_PERSON",
  "USER_NOT_FOUND",
  "CANNOT_CHANGE_SELF",
  "INVALID_ROLE",
  "ORDER_NOT_DELIVERY",
  "NOT_COMPLETED",
];
// Returns a translation key with namespace, ready to pass to t()
export const billingError = (msg?: string) => {
  const c = CODES.find((x) => msg?.includes(x));
  return c ? `billing:err.${c}` : `orders:${orderError(msg)}`;
};
