import { useTranslation } from "react-i18next";
import { useSettings } from "@/hooks/useSettings";
import { loc } from "@/utils/localized";

export default function ContactNumbers() {
  const { t, i18n } = useTranslation("orders");
  const { store: s } = useSettings();
  if (!s) return null;
  const nums = [
    s.primary_phone && { label: t("primaryNumber"), n: s.primary_phone },
    ...(s.extra_phones ?? []).map((n) => ({ label: t("primaryNumber"), n })),
    s.delivery_phone && { label: t("deliveryNumber"), n: s.delivery_phone },
  ].filter(Boolean) as { label: string; n: string }[];
  const instr = loc(
    i18n.language,
    s.customer_instructions,
    s.customer_instructions_gu,
  );
  if (nums.length === 0 && !instr) return null;
  return (
    <div className="space-y-1 text-sm">
      {nums.length > 0 && <p className="font-medium">{t("callFrom")}</p>}
      <ul className="flex flex-wrap gap-2">
        {nums.map((x, i) => (
          <li key={i}>
            <a
              href={`tel:${x.n}`}
              className="rounded-full border bg-white px-3 py-1"
            >
              {x.label}: {x.n}
            </a>
          </li>
        ))}
      </ul>
      {instr && <p className="whitespace-pre-line text-gray-700">{instr}</p>}
    </div>
  );
}
