import { useTranslation } from "react-i18next";
import {
  type Preset,
  type Range,
  addDays,
  presetRange,
  ymd,
} from "@/utils/dates";

export default function RangePicker({
  value,
  onChange,
  allowMonth,
}: {
  value: Range;
  onChange: (r: Range) => void;
  allowMonth?: boolean;
}) {
  const { t } = useTranslation("analytics");
  const presets: { k: Exclude<Preset, "custom" | "month">; label: string }[] = [
    { k: "today", label: t("today") },
    { k: "7d", label: t("last7") },
    { k: "30d", label: t("last30") },
    { k: "90d", label: t("last90") },
  ];
  const chip = (on: boolean) =>
    `rounded-full border px-3 py-1 text-sm ${on ? "bg-green-600 text-white" : "bg-white"}`;
  const pickMonth = (v: string) => {
    if (!v) return;
    const [y, m] = v.split("-").map(Number);
    onChange({ preset: "month", from: `${v}-01`, to: ymd(new Date(y, m, 0)) });
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      {presets.map((p) => (
        <button
          key={p.k}
          className={chip(value.preset === p.k)}
          onClick={() => onChange({ preset: p.k, ...presetRange(p.k) })}
        >
          {p.label}
        </button>
      ))}
      {allowMonth && (
        <label
          className={`${chip(value.preset === "month")} flex items-center gap-2`}
        >
          {t("month")}
          <input
            type="month"
            className="bg-transparent text-black"
            value={value.preset === "month" ? value.from.slice(0, 7) : ""}
            max={ymd(new Date()).slice(0, 7)}
            onChange={(e) => pickMonth(e.target.value)}
          />
        </label>
      )}
      <button
        className={chip(value.preset === "custom")}
        onClick={() =>
          onChange({ preset: "custom", from: value.from, to: value.to })
        }
      >
        {t("custom")}
      </button>
      {value.preset === "custom" && (
        <span className="flex flex-wrap items-center gap-2 text-sm">
          <label>
            {t("from")}{" "}
            <input
              type="date"
              className="rounded border px-2 py-1"
              value={value.from}
              max={value.to}
              onChange={(e) =>
                e.target.value && onChange({ ...value, from: e.target.value })
              }
            />
          </label>
          <label>
            {t("to")}{" "}
            <input
              type="date"
              className="rounded border px-2 py-1"
              value={value.to}
              min={value.from}
              max={ymd(addDays(new Date(), 0))}
              onChange={(e) =>
                e.target.value && onChange({ ...value, to: e.target.value })
              }
            />
          </label>
        </span>
      )}
    </div>
  );
}
