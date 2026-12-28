import { Navigate, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth, type Role } from "@/hooks/useAuth";
import LoadingScreen from "@/components/LoadingScreen";

// <RequireAuth /> = any logged-in user, <RequireAuth roles={[...]} /> = staff only
export default function RequireAuth({ roles }: { roles?: Role[] }) {
  const { session, roles: mine, loading } = useAuth();
  const { t } = useTranslation();
  if (loading) return <LoadingScreen />;
  if (!session) return <Navigate to="/login" replace />;
  if (roles && !roles.some((r) => mine.includes(r)))
    return <p className="p-6">{t("noAccess")}</p>;
  return <Outlet />;
}
