import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";
import { type Notif, notifLink, notifText } from "@/services/notifText";
import PushToggle from "@/components/PushToggle";
import { ListSkeleton } from "@/components/Skeleton";

export default function NotificationsPage() {
  const { t, i18n } = useTranslation(["notifications", "orders"]);
  const nav = useNavigate();
  const qc = useQueryClient();
  const { session, roles } = useAuth();
  const uid = session!.user.id;
  const boss = roles.includes("OWNER") || roles.includes("ADMIN");
  const locale = i18n.language === "gu" ? "gu-IN" : "en-IN";
  const [limit, setLimit] = useState(30);
  useRealtimeRefresh("notifications", [["notifications"]]);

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

  // ---- helpers for instant (optimistic) updates ----
  const snapshot = async () => {
    await qc.cancelQueries({ queryKey: ["notifications"] });
    await qc.cancelQueries({ queryKey: ["notif-count"] });
    return {
      lists: qc.getQueriesData<Notif[]>({ queryKey: ["notifications"] }),
      counts: qc.getQueriesData<number>({ queryKey: ["notif-count"] }),
    };
  };
  type Snap = Awaited<ReturnType<typeof snapshot>>;
  const rollback = (s?: Snap) => {
    s?.lists.forEach(([k, v]) => qc.setQueryData(k, v));
    s?.counts.forEach(([k, v]) => qc.setQueryData(k, v));
  };
  const editLists = (fn: (l: Notif[]) => Notif[]) =>
    qc.setQueriesData<Notif[]>({ queryKey: ["notifications"] }, (old) =>
      old ? fn(old) : old,
    );
  const editCount = (fn: (n: number) => number) =>
    qc.setQueriesData<number>({ queryKey: ["notif-count"] }, (old) =>
      old == null ? old : Math.max(0, fn(old)),
    );
  const settle = () => {
    qc.invalidateQueries({ queryKey: ["notifications"] });
    qc.invalidateQueries({ queryKey: ["notif-count"] });
  };

  const markAll = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("user_id", uid)
        .eq("is_read", false);
      if (error) throw error;
    },
    onMutate: async () => {
      const s = await snapshot();
      editLists((l) => l.map((n) => ({ ...n, is_read: true })));
      editCount(() => 0);
      return s;
    },
    onError: (_e, _v, s) => rollback(s),
    onSettled: settle,
  });

  const deleteRead = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("notifications")
        .delete()
        .eq("user_id", uid)
        .eq("is_read", true);
      if (error) throw error;
    },
    onMutate: async () => {
      const s = await snapshot();
      editLists((l) => l.filter((n) => !n.is_read));
      return s;
    },
    onError: (_e, _v, s) => rollback(s),
    onSettled: settle,
  });

  const markOne = useMutation({
    mutationFn: async (n: Notif) => {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", n.id);
      if (error) throw error;
    },
    onMutate: async (n: Notif) => {
      const s = await snapshot();
      editLists((l) =>
        l.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)),
      );
      editCount((c) => c - 1);
      return s;
    },
    onError: (_e, _n, s) => rollback(s),
    onSettled: settle,
  });

  const deleteOne = useMutation({
    mutationFn: async (n: Notif) => {
      const { error } = await supabase
        .from("notifications")
        .delete()
        .eq("id", n.id);
      if (error) throw error;
    },
    onMutate: async (n: Notif) => {
      const s = await snapshot();
      editLists((l) => l.filter((x) => x.id !== n.id));
      if (!n.is_read) editCount((c) => c - 1);
      return s;
    },
    onError: (_e, _n, s) => rollback(s),
    onSettled: settle,
  });

  const open = (n: Notif) => {
    if (!n.is_read) markOne.mutate(n); // no waiting: the page opens at once
    const l = notifLink(n, boss);
    if (l) nav(l);
  };
  const onDeleteRead = () => {
    if (confirm(t("confirmDeleteRead"))) deleteRead.mutate();
  };

  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">{t("title")}</h1>
        <div className="flex gap-4 text-sm">
          <button className="underline" onClick={() => markAll.mutate()}>
            {t("markAll")}
          </button>
          <button className="text-red-600 underline" onClick={onDeleteRead}>
            {t("deleteRead")}
          </button>
        </div>
      </div>
      <PushToggle />
      {isLoading && <ListSkeleton />}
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
                onClick={() => deleteOne.mutate(n)}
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
