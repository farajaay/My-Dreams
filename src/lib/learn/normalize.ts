/** Arabic-aware search folding: diacritics, tatweel, alef/hamza, ta marbuta, ya, digits, case. */
const DIACRITICS = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

export function foldArabic(s: string): string {
  return s
    .normalize("NFKC")
    .replace(DIACRITICS, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Every query word must appear somewhere in the haystack. */
export function matches(haystack: string, query: string): boolean {
  const q = foldArabic(query);
  if (!q) return true;
  const h = foldArabic(haystack);
  return q.split(" ").every((w) => h.includes(w));
}
