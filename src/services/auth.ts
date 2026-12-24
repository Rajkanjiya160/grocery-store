import { supabase } from "@/lib/supabase";
import { removeDeviceFromServer } from "@/services/push";

// Hidden login address for phone-only users. Never change it after customers have registered.
const PHONE_DOMAIN = "phone.example.com";
const phoneToEmail = (p: string) => `${p}@${PHONE_DOMAIN}`;
export const isPhone = (v: string) => /^[6-9]\d{9}$/.test(v);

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

// logging out also stops this phone from receiving the previous person's alerts
export const signOut = async () => {
  await removeDeviceFromServer();
  await supabase.auth.signOut();
};
