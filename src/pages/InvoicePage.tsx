import { useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { downloadPdf } from "@/utils/pdf";
import InvoiceView from "@/components/InvoiceView";
import { ListSkeleton } from "@/components/Skeleton";

export default function InvoicePage({ admin }: { admin?: boolean }) {
  const { id } = useParams();
  const nav = useNavigate();
  const { roles } = useAuth();
  const { t } = useTranslation("billing");
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const back = admin ? "/admin/invoices" : "/invoices";

  const { data: inv, isLoading } = useQuery({
    queryKey: ["invoice", id],
    queryFn: async () =>
      (await supabase.from("invoices").select("*").eq("id", id!).maybeSingle())
        .data as any,
  });
  const { data: pay } = useQuery({
    queryKey: ["invoice-pay", inv?.order_id],
    enabled: !!inv,
    queryFn: async () =>
      (
        await supabase
          .from("payments")
          .select("method,status")
          .eq("order_id", inv.order_id)
          .maybeSingle()
      ).data as any,
  });

  if (isLoading) return <ListSkeleton />;
  if (!inv)
    return (
      <p>
        {t("noInvoices")}{" "}
        <Link to={back} className="underline">
          {t("back")}
        </Link>
      </p>
    );

  const pdf = async () => {
    if (!ref.current) return;
    setBusy(true);
    setErr("");
    try {
      await downloadPdf(ref.current, `${inv.invoice_number}.pdf`);
    } catch {
      setErr("billing:working");
    }
    setBusy(false);
  };
  const remove = async () => {
    if (!confirm(t("deleteInvoiceConfirm"))) return;
    await supabase.from("invoices").delete().eq("id", id!);
    nav(back, { replace: true });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <Link to={back} className="text-sm underline">
          ← {t("back")}
        </Link>
        <button
          disabled={busy}
          onClick={pdf}
          className="rounded-lg bg-green-600 px-4 py-2 text-sm text-white disabled:opacity-50"
        >
          {busy ? t("working") : t("downloadPdf")}
        </button>
        <button
          onClick={() => window.print()}
          className="rounded-lg border px-4 py-2 text-sm"
        >
          {t("print")}
        </button>
        {admin && (roles.includes("OWNER") || roles.includes("ADMIN")) && (
          <button onClick={remove} className="text-sm text-red-600 underline">
            {t("deleteInvoice")}
          </button>
        )}
      </div>
      <p className="text-xs text-gray-500">{t("invoiceLang")}</p>
      {err && <p className="text-sm text-red-600">PDF error</p>}
      <div className="overflow-x-auto rounded-lg border bg-gray-100 p-2">
        <InvoiceView ref={ref} inv={inv} pay={pay ?? null} />
      </div>
    </div>
  );
}
