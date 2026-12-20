import { Link } from "react-router-dom";
import { Bell } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";

export default function NotificationBell({
  to = "/notifications",
}: {
  to?: string;
}) {
  const { session } = useAuth();
  const uid = session?.user.id;
  useRealtimeRefresh("notifications", [["notif-count"], ["notifications"]]);
  const { data: n = 0 } = useQuery({
    queryKey: ["notif-count", uid],
    enabled: !!uid,
    queryFn: async () =>
      (
        await supabase
          .from("notifications")
          .select("id", { count: "exact", head: true })
          .eq("user_id", uid!)
          .eq("is_read", false)
      ).count ?? 0,
  });
  if (!uid) return null;
  return (
    <Link to={to} className="relative" aria-label="notifications">
      <Bell size={22} />
      {n > 0 && (
        <span className="absolute -right-2 -top-2 min-w-[1.1rem] rounded-full bg-red-600 px-1 text-center text-[10px] leading-[1.1rem] text-white">
          {n > 99 ? "99+" : n}
        </span>
      )}
    </Link>
  );
}
