import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";

export default function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const change = async (l: "en" | "gu") => {
    await i18n.changeLanguage(l);
    document.documentElement.lang = l;
    const { data } = await supabase.auth.getUser();
    if (data.user)
      await supabase
        .from("profiles")
        .update({ language: l })
        .eq("id", data.user.id);
  };
  return (
    <div className="flex overflow-hidden rounded-lg border text-sm">
      {(["en", "gu"] as const).map((l) => (
        <button
          key={l}
          onClick={() => change(l)}
          className={`px-3 py-1 ${i18n.language === l ? "bg-green-600 text-white" : ""}`}
        >
          {l === "en" ? "EN" : "ગુજ"}
        </button>
      ))}
    </div>
  );
}
