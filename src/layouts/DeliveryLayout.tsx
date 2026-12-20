import { Link, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { signOut } from "@/services/auth";
import { useAuth } from "@/hooks/useAuth";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import UserBadge from "@/components/UserBadge";
import NotificationBell from "@/components/NotificationBell";
import PushToggle from "@/components/PushToggle";

export default function DeliveryLayout() {
  const { t } = useTranslation(["billing", "common"]);
  const { roles } = useAuth();
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="flex flex-wrap items-center justify-between gap-2 bg-green-700 p-3 text-white">
        <Link to="/delivery" className="font-semibold">
          {t("billing:deliveryPanel")}
        </Link>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <NotificationBell />
          {roles.some((r) => r === "OWNER" || r === "ADMIN") && (
            <Link to="/admin" className="underline">
              {t("common:admin")}
            </Link>
          )}
          <Link to="/" className="underline">
            {t("common:home")}
          </Link>
          <UserBadge />
          <button onClick={signOut} className="underline">
            {t("common:logout")}
          </button>
          <LanguageSwitcher />
        </div>
      </header>
      <main className="mx-auto max-w-2xl space-y-3 p-3">
        <PushToggle banner />
        <Outlet />
      </main>
    </div>
  );
}
