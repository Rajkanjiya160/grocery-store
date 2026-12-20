import { useTranslation } from "react-i18next";
import { useAuth, type Role } from "@/hooks/useAuth";

const ORDER: Role[] = [
  "OWNER",
  "ADMIN",
  "INVENTORY_MANAGER",
  "DELIVERY_PERSON",
];

export default function UserBadge() {
  const { t } = useTranslation(["billing", "common"]);
  const { session, profile, roles } = useAuth();
  if (!session) return null;
  const top = ORDER.find((r) => roles.includes(r));
  return (
    <span className="rounded-full border px-3 py-1 text-xs">
      {profile?.full_name ?? ""} ·{" "}
      {top ? t(`billing:roleName.${top}`) : t("common:customer")}
    </span>
  );
}
