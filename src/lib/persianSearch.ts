const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Normalize Persian search text: Yeh/Kaf variants, ZWNJ, and digits. */
export function normalizePersianSearch(value: string): string {
  let text = value.normalize("NFKC");
  text = text.replace(/ي/g, "ی").replace(/ى/g, "ی").replace(/ك/g, "ک");
  text = text.replace(/\u200c/g, "");
  text = text.replace(/[۰-۹]/g, (digit) => String(PERSIAN_DIGITS.indexOf(digit)));
  text = text.replace(/[٠-٩]/g, (digit) => String(ARABIC_DIGITS.indexOf(digit)));
  return text.replace(/\s+/g, " ").trim().toLocaleLowerCase("fa");
}

export function searchDocument(name: string, serviceNames: readonly string[] = []): string {
  return normalizePersianSearch(`${name} ${serviceNames.join(" ")}`);
}
