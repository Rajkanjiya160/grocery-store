import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { orderError } from "@/services/orders";
import OrderItemsEditor from "@/components/OrderItemsEditor";
import { ListSkeleton } from "@/components/Skeleton";

export default function EditOrder() {
  const { id } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const { t } = useTranslation("orders");
  const [changes, setChanges] = useState<any[]>([]);
  const [reason, setReason] = useState("");
  const [instr, setInstr] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const { data: o, isLoading } = useQuery({
    queryKey: ["order-edit", id],
    queryFn: async () =>
      (
        await supabase
          .from("orders")
          .select("id,order_number,status,order_items(*)")
          .eq("id", id!)
          .maybeSingle()
      ).data as any,
  });

  if (isLoading) return <ListSkeleton />;
  if (!o) return <p>{t("err.NOT_FOUND")}</p>;
  if (!["PENDING", "ACCEPTED", "WAITING_FOR_CUSTOMER"].includes(o.status))
    return (
      <div className="space-y-2">
        <p>{t("editLocked")}</p>
        <Link to={`/orders/${id}`} className="underline">
          {t("back")}
        </Link>
      </div>
    );

  const canSend =
    !busy &&
    reason.trim() !== "" &&
    (changes.length > 0 || instr.trim() !== "");
  const send = async () => {
    setErr("");
    setBusy(true);
    const { error } = await supabase.rpc("create_modification_request", {
      p_order: id,
      p_changes: changes,
      p_reason: reason.trim(),
      p_instructions: instr.trim() || null,
    });
    setBusy(false);
    if (error) return setErr(orderError(error.message));
    ["mod-requests", "order"].forEach((k) =>
      qc.invalidateQueries({ queryKey: [k] }),
    );
    nav(`/orders/${id}`, { replace: true });
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link to={`/orders/${id}`} className="text-sm underline">
        ← {o.order_number}
      </Link>
      <h1 className="text-xl font-semibold">{t("editOrder")}</h1>
      <p className="text-sm text-gray-600">{t("editHint")}</p>
      <h2 className="font-medium">{t("currentItems")}</h2>
      <OrderItemsEditor
        items={o.order_items}
        admin={false}
        onChange={setChanges}
      />
      <label className="block text-sm font-medium">
        {t("reasonLabel")}
        <textarea
          rows={2}
          maxLength={500}
          className="mt-1 w-full rounded-lg border px-3 py-2 font-normal"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </label>
      <label className="block text-sm font-medium">
        {t("instructions")}
        <textarea
          rows={2}
          maxLength={500}
          className="mt-1 w-full rounded-lg border px-3 py-2 font-normal"
          value={instr}
          onChange={(e) => setInstr(e.target.value)}
        />
      </label>
      {changes.length === 0 && instr.trim() === "" && (
        <p className="text-sm text-gray-500">{t("noChanges")}</p>
      )}
      {err && <p className="text-sm text-red-600">{t(err)}</p>}
      <button
        disabled={!canSend}
        onClick={send}
        className="w-full rounded-full bg-green-600 py-3 font-medium text-white disabled:opacity-40"
      >
        {t("sendRequest")}
      </button>
    </div>
  );
}
