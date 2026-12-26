import { describe, expect, it } from "vitest";
import { businessSharePayload, businessShareUrl } from "@/lib/share";
import type { BusinessDetail } from "@/types/models";

const business = {
  id: "aria-beauty",
  name: "سالن زیبایی آریا",
  category: "خدمات زیبایی",
  rating: 4.9,
  mode: "booking",
  address: "تهران، میدان انقلاب",
  phone: "02188776655",
  addressText: "تهران، خیابان دقیق",
  mapPin: "موقعیت دقیق",
  lat: 35.7,
  lng: 51.4,
} as BusinessDetail;

describe("business sharing", () => {
  it("never puts online-booking contact or exact location in share text", () => {
    const payload = businessSharePayload(business, "https://example.test/business/aria-beauty");
    expect(payload.text).toContain(business.name);
    expect(payload.text).not.toContain(business.phone);
    expect(payload.text).not.toContain(business.addressText);
    expect(payload.text).not.toContain(business.mapPin);
    expect(payload.text).not.toContain("35.7");
    expect(payload.text).not.toContain("51.4");
  });

  it("builds BrowserRouter and HashRouter links without stale query parameters", () => {
    expect(businessShareUrl("aria-beauty", "https://example.test/?booking=1")).toBe("https://example.test/business/aria-beauty");
    expect(businessShareUrl("aria-beauty", "https://example.test/index.html#/business/aria-beauty?booking=1")).toBe("https://example.test/index.html#/business/aria-beauty");
  });
});
