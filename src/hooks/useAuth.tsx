import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export type Role = "OWNER" | "ADMIN" | "INVENTORY_MANAGER" | "DELIVERY_PERSON";
type Profile = { full_name: string; phone: string | null; language: string };
type Ctx = {
  session: Session | null;
  roles: Role[];
  profile: Profile | null;
  loading: boolean;
};
const AuthCtx = createContext<Ctx>({
  session: null,
  roles: [],
  profile: null,
  loading: true,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const lastUid = useRef<string | null>(null);

  const load = async (s: Session | null) => {
    const uid = s?.user.id ?? null;
    if (lastUid.current !== null && lastUid.current !== uid) qc.clear(); // different person: forget the previous person's data
    lastUid.current = uid;
    setSession(s);
    if (uid) {
      const [r, p] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", uid),
        supabase
          .from("profiles")
          .select("full_name,phone,language")
          .eq("id", uid)
          .maybeSingle(),
      ]);
      setRoles((r.data ?? []).map((x) => x.role as Role));
      setProfile((p.data as Profile) ?? null);
    } else {
      setRoles([]);
      setProfile(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => load(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      load(s);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return (
    <AuthCtx.Provider value={{ session, roles, profile, loading }}>
      {children}
    </AuthCtx.Provider>
  );
}
export const useAuth = () => useContext(AuthCtx);
