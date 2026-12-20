import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { signOut } from "@/services/auth";

export default function Account() {
  const { t } = useTranslation(["orders", "customer", "common", "billing"]);

  const row = "block rounded-2xl border bg-white p-4";
  return (
    <div className="mx-auto max-w-md space-y-3">
      <h1 className="text-xl font-semibold">{t("customer:account")}</h1>
      <Link to="/orders" className={row}>
        {t("orders:orders")}
      </Link>
      <Link to="/addresses" className={row}>
        {t("customer:addresses")}
      </Link>
      <Link to="/wishlist" className={row}>
        {t("customer:wishlist")}
      </Link>
      <Link to="/invoices" className={row}>
        {t("billing:myInvoices")}
      </Link>
      <button
        onClick={signOut}
        className={`${row} w-full text-left text-red-600`}
      >
        {t("common:logout")}
      </button>
    </div>
  );
}
