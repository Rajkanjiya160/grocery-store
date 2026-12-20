export const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

export type Preset = "today" | "7d" | "30d" | "90d" | "custom" | "month";
export type Range = { preset: Preset; from: string; to: string };

export function presetRange(p: Exclude<Preset, "custom" | "month">) {
  const t = new Date();
  const n = p === "today" ? 0 : p === "7d" ? 6 : p === "30d" ? 29 : 89;
  return { from: ymd(addDays(t, -n)), to: ymd(t) };
}
export const initRange = (
  p: Exclude<Preset, "custom" | "month"> = "30d",
): Range => ({ preset: p, ...presetRange(p) });
