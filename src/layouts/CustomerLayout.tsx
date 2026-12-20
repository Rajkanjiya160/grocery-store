import { type FormEvent, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Heart,
  Home,
  LayoutGrid,
  Search,
  ShoppingCart,
  User,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/hooks/useCart";
import { useSettings, useStoreName } from "@/hooks/useSettings";
import { signOut } from "@/services/auth";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import UserBadge from "@/components/UserBadge";
import NotificationBell from "@/components/NotificationBell";
import PushToggle from "@/components/PushToggle";

export default function CustomerLayout() {
  const { t } = useTranslation(["customer", "common", "orders", "billing"]);
  const { session, roles } = useAuth();
  const { count } = useCart();
  const { store } = useSettings();
  const storeName = useStoreName();
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const search = (e: FormEvent) => {
    e.preventDefault();
    nav(`/products?q=${encodeURIComponent(q.trim())}`);
  };

  const showAdmin = roles.some((r) => r !== "DELIVERY_PERSON");
  const showDelivery = roles.some((r) =>
    ["DELIVERY_PERSON", "OWNER", "ADMIN"].includes(r),
  );

  const tab = ({ isActive }: { isActive: boolean }) =>
    `flex flex-1 flex-col items-center gap-0.5 py-2 text-xs ${isActive ? "text-green-700" : "text-gray-500"}`;

  return (
    <div className="min-h-screen bg-gray-50 pb-16 md:pb-0">
      <header className="sticky top-0 z-20 bg-white shadow-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 p-3">
          <Link
            to="/"
            className="flex items-center gap-2 text-lg font-bold text-green-700"
          >
            {store?.logo_url && (
              <img
                src={store.logo_url}
                className="h-8 w-8 rounded object-contain"
              />
            )}
            {storeName}
          </Link>
          <form
            onSubmit={search}
            className="order-last flex w-full items-center rounded-full border bg-gray-50 px-3 md:order-none md:w-auto md:max-w-xl md:flex-1"
          >
            <Search size={18} className="text-gray-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("customer:searchPlaceholder")}
              className="w-full bg-transparent px-2 py-2 text-sm outline-none"
            />
          </form>
          <div className="ml-auto flex flex-wrap items-center gap-3 text-sm">
            {showAdmin && (
              <Link to="/admin" className="underline">
                {t("common:admin")}
              </Link>
            )}
            {showDelivery && (
              <Link to="/delivery" className="underline">
                {t("billing:deliveryPanel")}
              </Link>
            )}
            <Link to="/wishlist" className="hidden md:block">
              <Heart size={22} />
            </Link>
            <Link to="/cart" className="relative hidden md:block">
              <ShoppingCart size={22} />
              {count > 0 && (
                <span className="absolute -right-2 -top-2 rounded-full bg-green-600 px-1.5 text-xs text-white">
                  {count}
                </span>
              )}
            </Link>
            {session && (
              <Link to="/orders" className="hidden underline md:block">
                {t("orders:orders")}
              </Link>
            )}
            {session && (
              <Link to="/addresses" className="hidden underline md:block">
                {t("customer:addresses")}
              </Link>
            )}
            {session && <NotificationBell />}
            <UserBadge />
            {session ? (
              <button onClick={signOut} className="underline">
                {t("common:logout")}
              </button>
            ) : (
              <Link to="/login" className="underline">
                {t("common:login")}
              </Link>
            )}
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-3 md:p-4">
        <PushToggle banner />
        <Outlet />
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-20 flex border-t bg-white md:hidden">
        <NavLink to="/" end className={tab}>
          <Home size={20} />
          {t("customer:home")}
        </NavLink>
        <NavLink to="/products" className={tab}>
          <LayoutGrid size={20} />
          {t("customer:products")}
        </NavLink>
        <NavLink to="/wishlist" className={tab}>
          <Heart size={20} />
          {t("customer:wishlist")}
        </NavLink>
        <NavLink to="/cart" className={tab}>
          <span className="relative">
            <ShoppingCart size={20} />
            {count > 0 && (
              <span className="absolute -right-3 -top-2 rounded-full bg-green-600 px-1.5 text-[10px] text-white">
                {count}
              </span>
            )}
          </span>
          {t("customer:cart")}
        </NavLink>
        <NavLink to={session ? "/account" : "/login"} className={tab}>
          <User size={20} />
          {t("customer:account")}
        </NavLink>
      </nav>
    </div>
  );
}
