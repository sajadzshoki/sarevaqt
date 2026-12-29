import { Capacitor } from "@capacitor/core";

const TOKEN_KEY = "sarevaqt.apiAccessToken";

export function isAndroidApp(): boolean {
  return Capacitor.isNativePlatform();
}

export async function getApiAccessToken(): Promise<string | null> {
  if (!isAndroidApp()) return null;
  try {
    const { SecureStorage } = await import("@aparajita/capacitor-secure-storage");
    const value = await SecureStorage.getItem(TOKEN_KEY);
    return value;
  } catch {
    return null;
  }
}

export async function setApiAccessToken(token: string | null): Promise<void> {
  if (!isAndroidApp()) return;
  try {
    const { SecureStorage } = await import("@aparajita/capacitor-secure-storage");
    if (token) await SecureStorage.setItem(TOKEN_KEY, token);
    else await SecureStorage.removeItem(TOKEN_KEY);
  } catch {
    // Tests and web builds have no native secure storage.
  }
}
