import { useTranslation } from "react-i18next";
import { useSettings } from "@/hooks/useSettings";

export default function UpiQr({ amount }: { amount?: number }) {
  const { t } = useTranslation("billing");
  const { store } = useSettings();
  if (!store?.upi_qr_url)
    return <p className="text-sm text-red-600">{t("noQr")}</p>;
  return (
    <div className="space-y-1 text-center">
      <p className="text-sm font-medium">{t("showQr")}</p>
      {amount != null && (
        <p className="text-lg font-semibold">₹{amount.toFixed(2)}</p>
      )}
      <img
        src={store.upi_qr_url}
        alt="UPI QR"
        className="mx-auto max-h-80 rounded-lg border bg-white p-2"
      />
    </div>
  );
}
