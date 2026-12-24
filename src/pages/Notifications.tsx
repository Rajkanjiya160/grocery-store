import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";
import { type Notif, notifLink, notifText } from "@/services/notifText";
import PushToggle from "@/components/PushToggle";

export default function NotificationsPage() {
  const { t, i18n } = useTranslation(["notifications", "orders"]);
  const nav = useNavigate();
  const qc = useQueryClient();
  const { session, roles } = useAuth();
  const uid = session!.user.id;
  const locale = i18n.language === "gu" ? "gu-IN" : "en-IN";
  const [limit, setLimit] = useState(30);
  useRealtimeRefresh("notifications", [["notifications"]]);
  const boss = roles.includes("OWNER") || roles.includes("ADMIN");

  const { data = [], isLoading } = useQuery({
    queryKey: ["notifications", uid, limit],
    queryFn: async () =>
      ((
        await supabase
          .from("notifications")
          .select("*")
          .eq("user_id", uid)
          .order("created_at", { ascending: false })
          .limit(limit)
      ).data as Notif[]) ?? [],
  });
  const refresh = () =>
    ["notifications", "notif-count"].forEach((k) =>
      qc.invalidateQueries({ queryKey: [k] }),
    );

  const open = async (n: Notif) => {
    if (!n.is_read)
      await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", n.id);
    refresh();
    const l = notifLink(n, boss);
    if (l) nav(l);
  };
  const markAll = async () => {
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", uid)
      .eq("is_read", false);
    refresh();
  };
  const del = async (n: Notif) => {
    await supabase.from("notifications").delete().eq("id", n.id);
    refresh();
  };
  const delRead = async () => {
    if (!confirm(t("confirmDeleteRead"))) return;
    await supabase
      .from("notifications")
      .delete()
      .eq("user_id", uid)
      .eq("is_read", true);
    refresh();
  };

  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">{t("title")}</h1>
        <div className="flex gap-4 text-sm">
          <button className="underline" onClick={markAll}>
            {t("markAll")}
          </button>
          <button className="text-red-600 underline" onClick={delRead}>
            {t("deleteRead")}
          </button>
        </div>
      </div>
      <PushToggle />
      {isLoading && <p>...</p>}
      {!isLoading && data.length === 0 && (
        <p className="py-8 text-center text-gray-500">{t("none")}</p>
      )}
      <ul className="space-y-2">
        {data.map((n) => {
          const x = notifText(n, t, i18n.language);
          return (
            <li
              key={n.id}
              className={`flex items-start gap-2 rounded-xl border p-3 ${n.is_read ? "bg-white" : "border-green-300 bg-green-50"}`}
            >
              <button onClick={() => open(n)} className="flex-1 text-left">
                <p className={n.is_read ? "" : "font-semibold"}>{x.title}</p>
                {x.body && <p className="text-sm text-gray-700">{x.body}</p>}
                <p className="mt-1 text-xs text-gray-500">
                  {new Date(n.created_at).toLocaleString(locale)}
                </p>
              </button>
              <button
                onClick={() => del(n)}
                className="text-sm text-red-600 underline"
              >
                {t("delete")}
              </button>
            </li>
          );
        })}
      </ul>
      {data.length >= limit && (
        <button
          onClick={() => setLimit(limit + 30)}
          className="mx-auto block rounded-full border px-6 py-2"
        >
          {t("loadMore")}
        </button>
      )}
    </div>
  );
}
