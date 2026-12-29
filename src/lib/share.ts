import { Capacitor } from "@capacitor/core";
import { t } from "@/i18n";
import { formatDecimal } from "@/lib/format";
import type { BusinessDetail } from "@/types/models";

export interface BusinessSharePayload {
  title: string;
  text: string;
  url: string;
}

export type ShareResult = "shared" | "copied" | "cancelled" | "error";

/** Build a privacy-safe share URL for both BrowserRouter and Android HashRouter. */
export function businessShareUrl(businessId: string, href = window.location.href): string {
  const url = new URL(href);
  const path = `/business/${encodeURIComponent(businessId)}`;
  url.search = "";
  if (url.hash.startsWith("#/")) url.hash = path;
  else { url.pathname = path; url.hash = ""; }
  return url.toString();
}

/**
 * Online-booking contact and exact location never enter share text. The public
 * city/neighborhood label is sufficient to identify the destination.
 */
export function businessSharePayload(business: BusinessDetail, href = window.location.href): BusinessSharePayload {
  const online = business.mode !== "showcase";
  return {
    title: business.name,
    text: [
      business.name,
      business.category,
      t("common.ratingLabel", { rating: formatDecimal(business.rating) }),
      online ? t("business.onlineShare") : business.address,
    ].filter(Boolean).join("\n"),
    url: businessShareUrl(business.id, href),
  };
}

interface CapacitorSharePlugin {
  share: (options: BusinessSharePayload) => Promise<void>;
}

async function shareWithCapacitor(payload: BusinessSharePayload): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (Capacitor.isNativePlatform()) {
    const { Share } = await import("@capacitor/share");
    await Share.share(payload);
    return true;
  }
  // Keep compatibility with older Capacitor webview injections.
  const legacy = (window as unknown as { Capacitor?: { Plugins?: { Share?: CapacitorSharePlugin } } })
    .Capacitor?.Plugins?.Share;
  if (!legacy) return false;
  await legacy.share(payload);
  return true;
}

/** Clipboard copy with the legacy textarea fallback (shared by invite-code copy buttons). */
export async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(text); return; } catch { /* use the legacy fallback */ }
  }
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  if (!copied) throw new Error("copy failed");
}

/** Capacitor Share → Web Share API → clipboard/copy fallback. */
export async function shareBusiness(payload: BusinessSharePayload): Promise<ShareResult> {
  try {
    if (await shareWithCapacitor(payload)) return "shared";
    if (navigator.share) {
      await navigator.share(payload);
      return "shared";
    }
  } catch (reason) {
    if (typeof DOMException !== "undefined" && reason instanceof DOMException && reason.name === "AbortError") return "cancelled";
    // A failed native sheet can still be handled by the copy fallback.
  }
  try {
    await copyText(`${payload.text}\n${payload.url}`);
    return "copied";
  } catch {
    return "error";
  }
}
