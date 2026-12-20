import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { billingError } from "@/services/billing";

const ROLES = ["ADMIN", "INVENTORY_MANAGER", "DELIVERY_PERSON"];

export default function Staff() {
  const { t } = useTranslation("billing");
  const qc = useQueryClient();
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("DELIVERY_PERSON");
  const [rPhone, setRPhone] = useState("");
  const [rPass, setRPass] = useState("");
  const [rMsg, setRMsg] = useState("");
  const [msg, setMsg] = useState("");
  const { data = [] } = useQuery({
    queryKey: ["staff"],
    queryFn: async () =>
      ((await supabase.rpc("list_staff")).data as any[]) ?? [],
  });

  const change = async (p: string, r: string, grant: boolean) => {
    setMsg("");
    const { error } = await supabase.rpc("set_staff_role", {
      p_phone: p,
      p_role: r,
      p_grant: grant,
    });
    if (error) return setMsg(billingError(error.message));
    if (grant) setPhone("");
    setMsg("billing:saved");
    ["staff", "delivery-people"].forEach((k) =>
      qc.invalidateQueries({ queryKey: [k] }),
    );
  };
  const remove = (p: any, r: string) => {
    if (p.phone && confirm(t("removeRoleConfirm"))) change(p.phone, r, false);
  };

  const resetPw = async () => {
    setRMsg("");
    const { error } = await supabase.rpc("owner_reset_password", {
      p_phone: rPhone,
      p_password: rPass,
    });
    if (error) return setRMsg(billingError(error.message));
    setRPhone("");
    setRPass("");
    setRMsg("billing:resetDone");
  };

  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-xl font-semibold">{t("staffTitle")}</h1>
      <p className="text-sm text-gray-600">{t("staffHint")}</p>
      <div className="flex flex-wrap gap-2">
        <input
          className="rounded-lg border px-3 py-2"
          inputMode="numeric"
          maxLength={10}
          placeholder={t("staffMobile")}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <select
          className="rounded-lg border px-3 py-2"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {t(`roleName.${r}`)}
            </option>
          ))}
        </select>
        <button
          disabled={!/^[6-9]\d{9}$/.test(phone)}
          onClick={() => change(phone, role, true)}
          className="rounded-lg bg-green-600 px-4 py-2 text-white disabled:opacity-40"
        >
          {t("giveRole")}
        </button>
      </div>
      {msg && (
        <p
          className={`text-sm ${msg === "billing:saved" ? "text-green-700" : "text-red-600"}`}
        >
          {t(msg)}
        </p>
      )}
      {data.length === 0 && <p className="text-gray-500">{t("noStaff")}</p>}
      <ul className="divide-y rounded-xl border bg-white">
        {data.map((p: any) => (
          <li
            key={p.user_id}
            className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm"
          >
            <span>
              {p.full_name} · {p.phone}
            </span>
            <span className="flex flex-wrap gap-2">
              {p.roles.map((r: string) => (
                <span
                  key={r}
                  className="rounded-full bg-green-100 px-3 py-1 text-green-800"
                >
                  {t(`roleName.${r}`)}
                  {r !== "OWNER" && (
                    <button
                      className="ml-2 text-red-600"
                      onClick={() => remove(p, r)}
                      aria-label="remove"
                    >
                      ×
                    </button>
                  )}
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
      <section className="space-y-2 rounded-2xl border bg-white p-4">
        <h2 className="font-medium">{t("resetTitle")}</h2>
        <p className="text-sm text-gray-600">{t("resetHint")}</p>
        <div className="flex flex-wrap gap-2">
          <input
            className="rounded-lg border px-3 py-2"
            inputMode="numeric"
            maxLength={10}
            placeholder={t("staffMobile")}
            value={rPhone}
            onChange={(e) => setRPhone(e.target.value)}
          />
          <input
            className="rounded-lg border px-3 py-2"
            type="text"
            placeholder={t("newPassword")}
            value={rPass}
            onChange={(e) => setRPass(e.target.value)}
          />
          <button
            disabled={!/^[6-9]\d{9}$/.test(rPhone) || rPass.length < 8}
            onClick={resetPw}
            className="rounded-lg bg-green-600 px-4 py-2 text-white disabled:opacity-40"
          >
            {t("resetBtn")}
          </button>
        </div>
        {rMsg && (
          <p
            className={`text-sm ${rMsg === "billing:resetDone" ? "text-green-700" : "text-red-600"}`}
          >
            {t(rMsg)}
          </p>
        )}
      </section>
    </div>
  );
}
