import { NavLink, Link, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { signOut } from "@/services/auth";
import { type Role, useAuth } from "@/hooks/useAuth";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import UserBadge from "@/components/UserBadge";
import NotificationBell from "@/components/NotificationBell";
import PushToggle from "@/components/PushToggle";

const OA: Role[] = ["OWNER", "ADMIN"];
const links: { to: string; key: string; end?: boolean; roles?: Role[] }[] = [
  { to: "/admin", key: "common:dashboard", end: true },
  { to: "/admin/orders", key: "orders:adminOrders", roles: OA },
  { to: "/admin/deliveries", key: "billing:deliveries", roles: OA },
  { to: "/admin/categories", key: "admin:categories" },
  { to: "/admin/products", key: "admin:products" },
  { to: "/admin/inventory", key: "admin:inventory" },
  { to: "/admin/suppliers", key: "admin:suppliers" },
  { to: "/admin/purchases", key: "admin:purchases" },
  { to: "/admin/invoices", key: "billing:invoices", roles: OA },
  { to: "/admin/staff", key: "billing:staff", roles: ["OWNER"] },
  { to: "/admin/settings", key: "admin:settings", roles: OA },
  { to: "/delivery", key: "billing:deliveryPanel", roles: OA },
  {
    to: "/admin/customer-analytics",
    key: "analytics:customerAnalytics",
    roles: OA,
  },
  {
    to: "/admin/product-analytics",
    key: "analytics:productAnalytics",
    roles: OA,
  },
  { to: "/admin/reports", key: "analytics:reports", roles: OA },
];

export default function AdminLayout() {
  const { t } = useTranslation([
    "common",
    "admin",
    "orders",
    "billing",
    "notifications",
    "analytics",
  ]);
  const { roles } = useAuth();
  return (
    <div className="min-h-screen">
      <header className="bg-green-700 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2 p-3">
          <span className="font-semibold">{t("common:admin")}</span>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <NotificationBell to="/admin/notifications" />
            <Link to="/" className="underline">
              {t("common:home")}
            </Link>
            <UserBadge />
            <button onClick={signOut} className="underline">
              {t("common:logout")}
            </button>
            <LanguageSwitcher />
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2 text-sm">
          {links
            .filter((l) => !l.roles || l.roles.some((r) => roles.includes(r)))
            .map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded px-3 py-1 ${isActive ? "bg-white text-green-800" : "hover:bg-green-600"}`
                }
              >
                {t(l.key)}
              </NavLink>
            ))}
        </nav>
      </header>
      <main className="space-y-4 p-4">
        <PushToggle banner />
        <Outlet />
      </main>
    </div>
  );
}
