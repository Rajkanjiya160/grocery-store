import { Link, NavLink, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LayoutDashboard, LogOut, Store, Truck } from "lucide-react";
import { signOut } from "@/services/auth";
import { useAuth } from "@/hooks/useAuth";
import { useSettings, useStoreName } from "@/hooks/useSettings";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import UserBadge from "@/components/UserBadge";
import NotificationBell from "@/components/NotificationBell";
import PushToggle from "@/components/PushToggle";
import SuspenseOutlet from "@/components/SuspenseOutlet";

export default function DeliveryLayout() {
  const { t } = useTranslation(["billing", "common"]);
  const { roles } = useAuth();
  const { store } = useSettings();
  const storeName = useStoreName();
  const isAdmin = roles.some((r) => r === "OWNER" || r === "ADMIN");

  const tab = ({ isActive }: { isActive: boolean }) =>
    `flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] ${isActive ? "font-semibold text-green-700" : "text-gray-500"}`;

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <header className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-3 py-2.5">
          <Link to="/delivery" className="flex min-w-0 items-center gap-2">
            {store?.logo_url ? (
              <img
                src={store.logo_url}
                alt=""
                className="h-9 w-9 rounded-lg object-contain"
              />
            ) : (
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-600 font-bold text-white">
                {Array.from(storeName)[0]}
              </span>
            )}
            <span className="min-w-0">
              <span className="block truncate font-bold text-green-800">
                {storeName}
              </span>
              <span className="block text-xs text-gray-500">
                {t("billing:deliveryPanel")}
              </span>
            </span>
          </Link>
          <div className="ml-auto flex items-center gap-3">
            <LanguageSwitcher />
            <NotificationBell />
            <span className="hidden sm:block">
              <UserBadge />
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-3 p-3">
        <PushToggle banner />
        <SuspenseOutlet />
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-30 flex border-t bg-white">
        <NavLink to="/delivery" className={tab}>
          <Truck size={22} />
          {t("billing:deliveryPanel")}
        </NavLink>
        {isAdmin && (
          <NavLink to="/admin" className={tab}>
            <LayoutDashboard size={22} />
            {t("common:admin")}
          </NavLink>
        )}
        <NavLink to="/" end className={tab}>
          <Store size={22} />
          {t("common:viewShop")}
        </NavLink>
        <button onClick={signOut} className={tab({ isActive: false })}>
          <LogOut size={22} />
          {t("common:logout")}
        </button>
      </nav>
    </div>
  );
}
