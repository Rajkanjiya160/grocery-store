import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Boxes,
  Building2,
  ClipboardList,
  FileBarChart,
  LayoutDashboard,
  LogOut,
  Menu,
  Navigation,
  Package,
  PackagePlus,
  Receipt,
  Settings,
  Store,
  Tags,
  Truck,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { type Role, useAuth } from "@/hooks/useAuth";
import { signOut } from "@/services/auth";
import { useSettings, useStoreName } from "@/hooks/useSettings";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import UserBadge from "@/components/UserBadge";
import NotificationBell from "@/components/NotificationBell";
import PushToggle from "@/components/PushToggle";
import SuspenseOutlet from "@/components/SuspenseOutlet";

type Item = {
  to: string;
  key: string;
  icon: LucideIcon;
  end?: boolean;
  roles?: Role[];
};
const OA: Role[] = ["OWNER", "ADMIN"];
const GROUPS: { label?: string; items: Item[] }[] = [
  {
    items: [
      {
        to: "/admin",
        key: "common:dashboard",
        icon: LayoutDashboard,
        end: true,
        roles: OA,
      },
    ],
  },
  {
    label: "common:navSales",
    items: [
      {
        to: "/admin/orders",
        key: "orders:adminOrders",
        icon: ClipboardList,
        roles: OA,
      },
      {
        to: "/admin/deliveries",
        key: "billing:deliveries",
        icon: Truck,
        roles: OA,
      },
      {
        to: "/delivery",
        key: "billing:deliveryPanel",
        icon: Navigation,
        roles: OA,
      },
      {
        to: "/admin/invoices",
        key: "billing:invoices",
        icon: Receipt,
        roles: OA,
      },
    ],
  },
  {
    label: "common:navCatalog",
    items: [
      { to: "/admin/categories", key: "admin:categories", icon: Tags },
      { to: "/admin/products", key: "admin:products", icon: Package },
      { to: "/admin/inventory", key: "admin:inventory", icon: Boxes },
      { to: "/admin/suppliers", key: "admin:suppliers", icon: Building2 },
      { to: "/admin/purchases", key: "admin:purchases", icon: PackagePlus },
    ],
  },
  {
    label: "common:navInsights",
    items: [
      {
        to: "/admin/customer-analytics",
        key: "analytics:customerAnalytics",
        icon: Users,
        roles: OA,
      },
      {
        to: "/admin/product-analytics",
        key: "analytics:productAnalytics",
        icon: BarChart3,
        roles: OA,
      },
      {
        to: "/admin/reports",
        key: "analytics:reports",
        icon: FileBarChart,
        roles: OA,
      },
    ],
  },
  {
    label: "common:navManage",
    items: [
      {
        to: "/admin/staff",
        key: "billing:staff",
        icon: UserCog,
        roles: OA,
      },
      {
        to: "/admin/settings",
        key: "admin:settings",
        icon: Settings,
        roles: OA,
      },
    ],
  },
];

export default function AdminLayout() {
  const { t } = useTranslation([
    "common",
    "admin",
    "orders",
    "billing",
    "analytics",
    "notifications",
  ]);
  const { roles } = useAuth();
  const { store } = useSettings();
  const storeName = useStoreName();
  const here = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [here.pathname]);

  const groups = GROUPS.map((g) => ({
    ...g,
    items: g.items.filter(
      (l) => !l.roles || l.roles.some((r) => roles.includes(r)),
    ),
  })).filter((g) => g.items.length > 0);

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link to="/admin" className="flex items-center gap-2 border-b px-4 py-4">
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
            {t("common:admin")}
          </span>
        </span>
      </Link>
      <nav className="flex-1 space-y-4 overflow-y-auto p-3">
        {groups.map((g, gi) => (
          <div key={gi}>
            {g.label && (
              <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                {t(g.label)}
              </p>
            )}
            <ul className="space-y-0.5">
              {g.items.map(({ to, key, icon: Icon, end }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium ${isActive ? "bg-green-600 text-white shadow-sm" : "text-gray-700 hover:bg-green-50"}`
                    }
                  >
                    <Icon size={18} />
                    {t(key)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="space-y-1 border-t p-3 text-sm">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-xl px-3 py-2 text-gray-700 hover:bg-green-50"
        >
          <Store size={18} />
          {t("common:viewShop")}
        </Link>
        <button
          onClick={signOut}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-red-600 hover:bg-red-50"
        >
          <LogOut size={18} />
          {t("common:logout")}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 md:pl-64">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r bg-white md:block">
        {sidebar}
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-72 bg-white shadow-xl">
            <button
              className="absolute right-3 top-4 rounded-full p-1 text-gray-500"
              onClick={() => setOpen(false)}
              aria-label="close"
            >
              <X size={20} />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <header className="sticky top-0 z-30 flex items-center gap-3 border-b bg-white/95 px-3 py-2.5 backdrop-blur">
        <button
          className="rounded-lg p-1.5 text-gray-700 md:hidden"
          onClick={() => setOpen(true)}
          aria-label="menu"
        >
          <Menu size={22} />
        </button>
        <div className="ml-auto flex items-center gap-3">
          <LanguageSwitcher />
          <NotificationBell to="/admin/notifications" />
          <span className="hidden sm:block">
            <UserBadge />
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-4 p-3 md:p-6">
        <PushToggle banner />
        <SuspenseOutlet />
      </main>
    </div>
  );
}
