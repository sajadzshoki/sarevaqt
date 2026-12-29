/**
 * Payout destination entry for settlement requests (D143): Iranian bank
 * card numbers (16 digits, Luhn) and IBANs (IR + 22 digits, mod-97).
 * Normalizers keep digits only (IBAN always carries the IR prefix);
 * validators accept the same loose input the form produces.
 */

export function normalizeCardNumber(value: string): string {
  return value.replace(/\D/g, "").slice(0, 16);
}

export function formatCardNumber(value: string): string {
  return normalizeCardNumber(value).replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function isValidCardNumber(value: string): boolean {
  const digits = normalizeCardNumber(value);
  if (digits.length !== 16) return false;
  let total = 0;
  for (let index = 0; index < digits.length; index += 1) {
    let digit = Number(digits[digits.length - 1 - index]);
    if (index % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    total += digit;
  }
  return total % 10 === 0;
}

export function normalizeIban(value: string): string {
  const compact = value.toUpperCase().replace(/[\s-]/g, "");
  if (/^\d{24}$/.test(compact)) return `IR${compact}`;
  if (compact.startsWith("IR")) return compact.slice(0, 26);
  return compact;
}

function mod97(value: string): number {
  let remainder = 0;
  for (const char of value) {
    if (char >= "0" && char <= "9") {
      remainder = (remainder * 10 + Number(char)) % 97;
    } else {
      remainder = (remainder * 100 + (char.charCodeAt(0) - 55)) % 97;
    }
  }
  return remainder;
}

export function isValidIban(value: string): boolean {
  const iban = normalizeIban(value);
  if (!/^IR\d{24}$/.test(iban)) return false;
  return mod97(`${iban.slice(4)}1827${iban.slice(2, 4)}`) === 1;
}

export function formatIban(value: string): string {
  return normalizeIban(value).replace(/(.{4})(?=.)/g, "$1 ");
}

/** Display form for a stored destination: only the last four digits survive. */
export function maskDestination(method: "card" | "iban", destination: string): string {
  const digits = destination.replace(/\D/g, "");
  const tail = digits.slice(-4);
  if (method === "card") return `•••• •••• •••• ${tail}`;
  return `IR•• •••• •••• •••• •••• ${tail}`;
}
