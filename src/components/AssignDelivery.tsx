import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { billingError } from "@/services/billing";

export default function AssignDelivery({
  orderId,
  status,
}: {
  orderId: string;
  status: string;
}) {
  const { t } = useTranslation("billing");
  const qc = useQueryClient();
  const { session } = useAuth();
  const me = session?.user.id;
  const [sel, setSel] = useState("");
  const [msg, setMsg] = useState("");
  const { data: asg } = useQuery({
    queryKey: ["assignment", orderId],
    queryFn: async () =>
      (
        await supabase
          .from("delivery_assignments")
          .select("*")
          .eq("order_id", orderId)
          .maybeSingle()
      ).data as any,
  });
  const { data: people = [] } = useQuery({
    queryKey: ["delivery-people"],
    queryFn: async () =>
      ((await supabase.rpc("list_delivery_people")).data as any[]) ?? [],
  });
  const refresh = () =>
    ["assignment", "admin-order", "admin-order-history", "deliveries"].forEach(
      (k) => qc.invalidateQueries({ queryKey: [k] }),
    );

  const assign = async (userId: string) => {
    if (!userId) return;
    setMsg("");
    const { error } = await supabase.rpc("assign_delivery", {
      p_order: orderId,
      p_user: userId,
    });
    if (error) return setMsg(billingError(error.message));
    setSel("");
    setMsg("billing:saved");
    refresh();
  };
  const unassign = async () => {
    if (!confirm(t("unassignConfirm"))) return;
    setMsg("");
    const { error } = await supabase.rpc("unassign_delivery", {
      p_order: orderId,
    });
    if (error) return setMsg(billingError(error.message));
    refresh();
  };

  return (
    <div className="space-y-2 rounded-xl border bg-white p-3 text-sm">
      <p className="font-medium">
        {t("assignDelivery")}:{" "}
        {asg ? (
          `${asg.delivery_name}${asg.delivery_phone ? ` · ${asg.delivery_phone}` : ""}`
        ) : (
          <span className="text-red-600">{t("notAssigned")}</span>
        )}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {me && asg?.delivery_user_id !== me && (
          <button
            onClick={() => assign(me)}
            className="rounded-lg bg-green-600 px-4 py-2 text-white"
          >
            {t("assignToMe")}
          </button>
        )}
        {people.length > 1 && (
          <>
            <select
              className="rounded-lg border px-3 py-2"
              value={sel}
              onChange={(e) => setSel(e.target.value)}
            >
              <option value="">{t("selectPerson")}</option>
              {people.map((p: any) => (
                <option key={p.user_id} value={p.user_id}>
                  {p.full_name}
                  {p.phone ? ` · ${p.phone}` : ""}
                </option>
              ))}
            </select>
            <button
              disabled={!sel}
              onClick={() => assign(sel)}
              className="rounded-lg border px-4 py-2 disabled:opacity-40"
            >
              {asg ? t("changePerson") : t("assign")}
            </button>
          </>
        )}
        {asg && status !== "OUT_FOR_DELIVERY" && (
          <button onClick={unassign} className="text-red-600 underline">
            {t("unassign")}
          </button>
        )}
      </div>
      {msg && (
        <p
          className={
            msg === "billing:saved" ? "text-green-700" : "text-red-600"
          }
        >
          {t(msg)}
        </p>
      )}
    </div>
  );
}
