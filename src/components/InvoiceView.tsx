import { forwardRef } from "react";
import { useTranslation } from "react-i18next";
import { loc } from "@/utils/localized";

type Props = { inv: any; pay: { method?: string; status?: string } | null };

const InvoiceView = forwardRef<HTMLDivElement, Props>(({ inv, pay }, ref) => {
  const { t, i18n } = useTranslation("billing");
  const lang = i18n.language;
  const locale = lang === "gu" ? "gu-IN" : "en-IN";
  const d = inv.data,
    s = d.store ?? {};
  const rs = (n: number) => `₹${Number(n).toFixed(2)}`;
  const method = pay?.method ?? d.payment_method;

  return (
    <div
      ref={ref}
      id="invoice"
      style={{ width: 794 }}
      className="bg-white p-10 text-sm text-gray-900"
    >
      <div className="flex items-start justify-between border-b pb-4">
        <div className="flex items-start gap-3">
          {s.logo_url && (
            <img
              src={s.logo_url}
              crossOrigin="anonymous"
              alt=""
              className="h-16 w-16 object-contain"
            />
          )}
          <div>
            <p className="text-xl font-bold">{loc(lang, s.name, s.name_gu)}</p>
            {(s.address || s.address_gu) && (
              <p className="max-w-xs whitespace-pre-line text-gray-600">
                {loc(lang, s.address, s.address_gu)}
              </p>
            )}
            {s.phone && (
              <p className="text-gray-600">
                {t("phone")}: {s.phone}
              </p>
            )}
          </div>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold tracking-wide">{t("invoice")}</p>
          <p>
            {t("invoiceNo")}: <b>{inv.invoice_number}</b>
          </p>
          <p>
            {t("invoiceDate")}:{" "}
            {new Date(inv.issued_at).toLocaleDateString(locale)}
          </p>
          <p>
            {t("orderNo")}: {d.order_number}
          </p>
        </div>
      </div>

      <div className="py-4">
        <p className="font-semibold">{t("billTo")}</p>
        <p>
          {d.customer?.name}
          {d.customer?.phone && ` · ${d.customer.phone}`}
        </p>
        {d.fulfilment === "DELIVERY" ? (
          <p className="text-gray-600">
            {d.address?.recipient} · {d.address?.phone}
            <br />
            {d.address?.text}
          </p>
        ) : (
          <p className="text-gray-600">{t("storePickup")}</p>
        )}
      </div>

      <table className="w-full border-t">
        <thead>
          <tr className="border-b bg-gray-50 text-left">
            <th className="p-2">#</th>
            <th className="p-2">{t("colItem")}</th>
            <th className="p-2 text-right">{t("colQty")}</th>
            <th className="p-2">{t("colUnit")}</th>
            <th className="p-2 text-right">{t("colPrice")}</th>
            <th className="p-2 text-right">{t("colTotal")}</th>
          </tr>
        </thead>
        <tbody>
          {d.items.map((i: any, n: number) => (
            <tr key={n} className="border-b">
              <td className="p-2">{n + 1}</td>
              <td className="p-2">
                {loc(lang, i.name, i.name_gu)} ({loc(lang, i.label, i.label_gu)}
                )
              </td>
              <td className="p-2 text-right">{i.qty}</td>
              <td className="p-2">{i.unit}</td>
              <td className="p-2 text-right">{rs(i.price)}</td>
              <td className="p-2 text-right">{rs(i.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="ml-auto mt-4 w-72 space-y-1">
        <div className="flex justify-between">
          <span>{t("subtotal")}</span>
          <span>{rs(d.subtotal)}</span>
        </div>
        {d.fulfilment === "DELIVERY" && (
          <div className="flex justify-between">
            <span>{t("deliveryCharge")}</span>
            <span>
              {Number(d.delivery_charge) === 0
                ? t("free")
                : rs(d.delivery_charge)}
            </span>
          </div>
        )}
        {Number(d.discount) > 0 && (
          <div className="flex justify-between">
            <span>{t("discount")}</span>
            <span>-{rs(d.discount)}</span>
          </div>
        )}
        <div className="flex justify-between border-t pt-2 text-lg font-bold">
          <span>{t("grandTotal")}</span>
          <span>{rs(d.total)}</span>
        </div>
      </div>

      <div className="mt-6 space-y-1 text-gray-700">
        {method && (
          <p>
            {t("paymentMethod")}: {t(`orders:payMethod.${method}`)}
          </p>
        )}
        {pay?.status && (
          <p>
            {t("paymentStatus")}: {t(`orders:payStatus.${pay.status}`)}
          </p>
        )}
      </div>
      <p className="mt-8 text-center text-gray-500">{t("thanks")}</p>
    </div>
  );
});
export default InvoiceView;
