import { supabase } from "@/lib/supabase";

// Hidden login address for phone-only users. If signup says "email invalid",
// change this to a domain you own.
const PHONE_DOMAIN = "phone.example.com";
const phoneToEmail = (p: string) => `${p}@${PHONE_DOMAIN}`;
export const isPhone = (v: string) => /^[0-9]\d{9}$/.test(v);

export const signUp = (d: {
  name: string;
  phone: string;
  email?: string;
  password: string;
}) =>
  supabase.auth.signUp({
    email: d.email || phoneToEmail(d.phone),
    password: d.password,
    options: {
      data: { full_name: d.name, phone: d.phone, real_email: d.email ?? "" },
    },
  });

export const signIn = (id: string, password: string) =>
  supabase.auth.signInWithPassword({
    email: isPhone(id) ? phoneToEmail(id) : id,
    password,
  });

export const signOut = () => supabase.auth.signOut();
