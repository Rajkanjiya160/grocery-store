// Show Gujarati text when the language is Gujarati and the field is filled, else English
export const loc = (lang: string, en?: string | null, gu?: string | null) =>
  lang.startsWith("gu") && gu ? gu : (en ?? "");
