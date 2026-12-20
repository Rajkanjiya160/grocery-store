import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export function useWishlist() {
  const { session } = useAuth();
  const qc = useQueryClient();
  const uid = session?.user.id;
  const key = ["wishlist-ids", uid];

  const { data: ids = [] } = useQuery({
    queryKey: key,
    enabled: !!uid,
    queryFn: async () =>
      (
        (await supabase.from("wishlist_items").select("product_id")).data ?? []
      ).map((r) => r.product_id as string),
  });

  const m = useMutation({
    mutationFn: async ({ id, like }: { id: string; like: boolean }) => {
      const { error } = like
        ? await supabase.from("wishlist_items").insert({ product_id: id })
        : await supabase
            .from("wishlist_items")
            .delete()
            .eq("product_id", id)
            .eq("user_id", uid!);
      if (error) throw error;
    },
    onMutate: async ({ id, like }) => {
      // 1. change the heart immediately
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<string[]>(key) ?? [];
      qc.setQueryData(
        key,
        like
          ? [...prev.filter((x) => x !== id), id]
          : prev.filter((x) => x !== id),
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => qc.setQueryData(key, ctx?.prev ?? []), // 2. server said no: go back
    onSettled: () => {
      qc.invalidateQueries({ queryKey: key });
      qc.invalidateQueries({ queryKey: ["wishlist"] });
    },
  });

  // returns false when the user is not logged in (the caller then opens the login page)
  const toggle = (productId: string) => {
    if (!uid) return false;
    m.mutate({ id: productId, like: !ids.includes(productId) });
    return true;
  };
  return { ids, toggle };
}
