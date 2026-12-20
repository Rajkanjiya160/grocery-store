export const one = <T>(x: T | T[] | null | undefined): T | null =>
  Array.isArray(x) ? (x[0] ?? null) : (x ?? null);

const CODES = [
  "NOT_AUTHENTICATED",
  "INVALID_REQUEST",
  "INVALID_ITEMS",
  "ITEM_UNAVAILABLE",
  "MIN_ORDER",
  "TOO_MANY_PENDING",
  "ADDRESS_REQUIRED",
  "ADDRESS_LOCATION_REQUIRED",
  "OUT_OF_AREA",
  "DISABLED",
  "NOT_CONFIGURED",
  "INVALID_LOCATION",
  "PICKUP_DISABLED",
  "PICKUP_TIME_INVALID",
  "STORE_HOLIDAY",
  "FORBIDDEN",
  "NOT_FOUND",
  "INVALID_TRANSITION",
  "REASON_REQUIRED",
  "REQUEST_PENDING",
  "REQUEST_STALE",
  "EMPTY_ORDER",
  "NOT_EDITABLE",
];
// returns a translation key inside the "orders" namespace
export const orderError = (msg?: string) =>
  `err.${CODES.find((c) => msg?.includes(c)) ?? "UNKNOWN"}`;

export const statusColor = (s: string) =>
  s === "COMPLETED"
    ? "bg-green-100 text-green-800"
    : s === "CANCELLED"
      ? "bg-red-100 text-red-800"
      : s === "WAITING_FOR_CUSTOMER"
        ? "bg-yellow-100 text-yellow-800"
        : "bg-blue-100 text-blue-800";
