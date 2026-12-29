import { type FormEvent, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ChevronRight,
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
import { loc } from "@/utils/localized";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import NotificationBell from "@/components/NotificationBell";
import { Skeleton } from "@/components/Skeleton";
import SuspenseOutlet from "@/components/SuspenseOutlet";

const hhmm = (v?: string | null) => (v ? v.slice(0, 5) : "");

export default function CustomerLayout() {
  const { t, i18n } = useTranslation([
    "customer",
    "common",
    "orders",
    "billing",
    "notifications",
  ]);
  const { session, roles, profile } = useAuth();
  const { count, subtotal } = useCart();
  const { store } = useSettings();
  const storeName = useStoreName();
  const nav = useNavigate();
  const here = useLocation();
  const menu = useRef<HTMLDetailsElement>(null);
  const [q, setQ] = useState("");
  const lang = i18n.language;

  useEffect(() => {
    menu.current?.removeAttribute("open");
  }, [here.pathname]);

  const search = (e: FormEvent) => {
    e.preventDefault();
    nav(`/products?q=${encodeURIComponent(q.trim())}`);
  };
  const showAdmin = roles.some((r) => r !== "DELIVERY_PERSON");
  const showDelivery = roles.some((r) =>
    ["DELIVERY_PERSON", "OWNER", "ADMIN"].includes(r),
  );
  const showCartBar =
    count > 0 &&
    !["/cart", "/checkout", "/login", "/register"].includes(here.pathname);
  const initial = Array.from(profile?.full_name ?? "?")[0]?.toUpperCase();
  const address = loc(lang, store?.address, store?.address_gu);
  const phones = [store?.primary_phone, ...(store?.extra_phones ?? [])].filter(
    Boolean,
  ) as string[];

  const tab = ({ isActive }: { isActive: boolean }) =>
    `flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] ${isActive ? "font-semibold text-green-700" : "text-gray-500"}`;
  const item = "block rounded-xl px-3 py-2 hover:bg-green-50";

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5">
          <Link to="/" className="flex min-w-0 items-center gap-2">
            {store?.logo_url ? (
              <img
                src={store.logo_url}
                alt=""
                className="h-9 w-9 rounded-lg object-contain"
              />
            ) : storeName ? (
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-600 font-bold text-white">
                {Array.from(storeName)[0]}
              </span>
            ) : (
              <Skeleton className="h-9 w-9" />
            )}
            {storeName ? (
              <span className="truncate text-lg font-bold text-green-800">
                {storeName}
              </span>
            ) : (
              <Skeleton className="h-5 w-32" />
            )}
          </Link>

          <form
            onSubmit={search}
            className="order-last flex w-full items-center rounded-2xl bg-gray-100 px-3 ring-green-500 focus-within:bg-white focus-within:ring-2 md:order-none md:max-w-xl md:flex-1"
          >
            <Search size={18} className="text-gray-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("customer:searchPlaceholder")}
              className="w-full bg-transparent px-2 py-2.5 text-sm outline-none"
            />
          </form>

          <div className="ml-auto flex items-center gap-3">
            <LanguageSwitcher />
            {session && <NotificationBell />}
            <Link
              to="/wishlist"
              className="hidden text-gray-700 md:block"
              aria-label={t("customer:wishlist")}
            >
              <Heart size={22} />
            </Link>
            <Link
              to="/cart"
              className="relative hidden text-gray-700 md:block"
              aria-label={t("customer:cart")}
            >
              <ShoppingCart size={22} />
              {count > 0 && (
                <span className="absolute -right-2 -top-2 rounded-full bg-green-600 px-1.5 text-[10px] font-semibold text-white">
                  {count}
                </span>
              )}
            </Link>

            {session ? (
              <details ref={menu} className="relative">
                <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border bg-white py-1 pl-1 pr-1 text-sm md:pr-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-green-600 font-semibold text-white">
                    {initial}
                  </span>
                  <span className="hidden max-w-[8rem] truncate md:block">
                    {profile?.full_name}
                  </span>
                </summary>
                <div className="absolute right-0 mt-2 w-60 rounded-2xl border bg-white p-2 text-sm shadow-xl">
                  <p className="truncate px-3 py-2 font-semibold">
                    {profile?.full_name}
                  </p>
                  <Link to="/orders" className={item}>
                    {t("orders:orders")}
                  </Link>
                  <Link to="/addresses" className={item}>
                    {t("customer:addresses")}
                  </Link>
                  <Link to="/wishlist" className={item}>
                    {t("customer:wishlist")}
                  </Link>
                  <Link to="/invoices" className={item}>
                    {t("billing:myInvoices")}
                  </Link>
                  <Link to="/notifications" className={item}>
                    {t("notifications:title")}
                  </Link>
                  {showAdmin && (
                    <Link
                      to="/admin"
                      className={`${item} font-medium text-green-700`}
                    >
                      {t("common:admin")}
                    </Link>
                  )}
                  {showDelivery && (
                    <Link
                      to="/delivery"
                      className={`${item} font-medium text-green-700`}
                    >
                      {t("billing:deliveryPanel")}
                    </Link>
                  )}
                  <button
                    onClick={signOut}
                    className={`${item} w-full text-left text-red-600`}
                  >
                    {t("common:logout")}
                  </button>
                </div>
              </details>
            ) : (
              <Link
                to="/login"
                className="rounded-full bg-green-600 px-4 py-1.5 text-sm font-medium text-white"
              >
                {t("common:login")}
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-3 pb-28 md:p-4 md:pb-10">
        <SuspenseOutlet />
      </main>

      <footer className="hidden border-t bg-white md:block">
        <div className="mx-auto grid max-w-6xl gap-6 p-6 text-sm text-gray-600 md:grid-cols-3">
          <div>
            <p className="mb-1 font-semibold text-gray-900">{storeName}</p>
            {address && <p className="whitespace-pre-line">{address}</p>}
          </div>
          <div>
            <p className="mb-1 font-semibold text-gray-900">
              {t("customer:contactUs")}
            </p>
            {phones.map((p) => (
              <a key={p} href={`tel:${p}`} className="block hover:underline">
                {p}
              </a>
            ))}
          </div>
          <div>
            {store?.opening_time && store?.closing_time && (
              <>
                <p className="mb-1 font-semibold text-gray-900">
                  {t("customer:hoursLabel")}
                </p>
                <p>
                  {hhmm(store.opening_time)} - {hhmm(store.closing_time)}
                </p>
              </>
            )}
          </div>
        </div>
      </footer>

      {showCartBar && (
        <Link
          to="/cart"
          className="fixed bottom-[4.5rem] left-3 right-3 z-30 flex items-center justify-between rounded-2xl bg-green-700 px-4 py-3 text-white shadow-lg md:bottom-4 md:left-auto md:right-4 md:w-80"
        >
          <span className="flex items-center gap-2 text-sm font-medium">
            <ShoppingCart size={18} />
            {t("customer:itemsCount", { count })} · ₹{subtotal.toFixed(0)}
          </span>
          <span className="flex items-center text-sm">
            {t("customer:viewCart")}
            <ChevronRight size={16} />
          </span>
        </Link>
      )}

      <nav className="fixed bottom-0 left-0 right-0 z-30 flex border-t bg-white md:hidden">
        <NavLink to="/" end className={tab}>
          <Home size={22} />
          {t("customer:home")}
        </NavLink>
        <NavLink to="/products" className={tab}>
          <LayoutGrid size={22} />
          {t("customer:products")}
        </NavLink>
        <NavLink to="/wishlist" className={tab}>
          <Heart size={22} />
          {t("customer:wishlist")}
        </NavLink>
        <NavLink to="/cart" className={tab}>
          <span className="relative">
            <ShoppingCart size={22} />
            {count > 0 && (
              <span className="absolute -right-3 -top-2 rounded-full bg-green-600 px-1.5 text-[10px] text-white">
                {count}
              </span>
            )}
          </span>
          {t("customer:cart")}
        </NavLink>
        <NavLink to={session ? "/account" : "/login"} className={tab}>
          <User size={22} />
          {t("customer:account")}
        </NavLink>
      </nav>
    </div>
  );
}
