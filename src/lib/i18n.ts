import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

const files = import.meta.glob("../locales/*/*.json", {
  eager: true,
  import: "default",
}) as Record<string, object>;
const resources: Record<string, Record<string, object>> = {};
for (const [path, json] of Object.entries(files)) {
  const m = path.match(/locales\/(\w+)\/(\w+)\.json/)!;
  (resources[m[1]] ??= {})[m[2]] = json;
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: "en",
    supportedLngs: ["en", "gu"],
    ns: ["common", "customer", "admin", "orders", "notifications", "billing"],
    defaultNS: "common",
    detection: {
      order: ["localStorage"],
      lookupLocalStorage: "lang",
      caches: ["localStorage"],
    },
    interpolation: { escapeValue: false },
  });
export default i18n;
