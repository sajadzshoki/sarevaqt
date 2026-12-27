import { describe, expect, it } from "vitest";
import { avatarGradientFor, avatarInitial } from "@/lib/avatar";

describe("avatar fallback", () => {
  it("is stable for the same user ID and uses only design-token colours", () => {
    const gradient = avatarGradientFor("customer-ali");
    expect(gradient).toBe(avatarGradientFor("customer-ali"));
    expect(gradient).not.toMatch(/#[0-9a-fA-F]{3,8}/);
    expect(gradient).toContain("var(--color-");
    // Violet/orange/pink token family only — no green/blue/random hues.
    expect(gradient).toMatch(/primary|accent|icon-from|icon-health-from/);
    expect(gradient).not.toMatch(/success|info|#0f766e|#2563eb/);
  });

  it("uses the first name character", () => {
    expect(avatarInitial("  علی مشتری")).toBe("ع");
    expect(avatarInitial("Alice")).toBe("A");
  });

  it("has no initial without a name, so the component shows a user icon", () => {
    expect(avatarInitial("")).toBe("");
    expect(avatarInitial(null)).toBe("");
    expect(avatarInitial(undefined)).toBe("");
  });
});
