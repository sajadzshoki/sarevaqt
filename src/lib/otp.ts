import { normalizePhone } from "@/lib/phone";

/** Extract exactly four ASCII digits from SMS OTP text; Persian digits are accepted. */
export function extractOtp(value: string): string {
  const normalized = normalizePhone(value).replace(/\D/g, "");
  const code = normalized.length >= 4 ? normalized.slice(-4) : normalized;
  return code.length === 4 ? code : "";
}

/** Request a native Android SMS fetch only after the user explicitly enables it. */
export async function requestSmsOtp(): Promise<string | null> {
  const capacitor = (window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean; Plugins?: { SmsRetriever?: { getMessage: () => Promise<{ message?: string }> } } };
  }).Capacitor;
  const plugin = capacitor?.Plugins?.SmsRetriever;
  if (!capacitor?.isNativePlatform?.() || !plugin) return null;
  try {
    const result = await plugin.getMessage();
    return extractOtp(result.message ?? "");
  } catch {
    return null;
  }
}

/** Android WebOTP is not exposed in WebView; web/PWA uses the standard API when available. */
export async function requestWebOtp(signal?: AbortSignal): Promise<string | null> {
  if (typeof window === "undefined" || !("OTPCredential" in window)) return null;
  try {
    const credential = await navigator.credentials.get({
      otp: { transport: ["sms"] },
      ...(signal ? { signal } : {}),
    } as CredentialRequestOptions) as { code?: string } | null;
    return credential?.code ? extractOtp(credential.code) : null;
  } catch {
    return null;
  }
}
