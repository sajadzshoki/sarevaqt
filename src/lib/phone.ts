/** Normalize Persian/Arabic digits and common phone punctuation for mock auth. */
export function normalizePhone(value: string): string {
  return value
    .trim()
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[\s()-]/g, "");
}

export function isValidPhone(value: string): boolean {
  return /^09\d{9}$/.test(normalizePhone(value));
}
