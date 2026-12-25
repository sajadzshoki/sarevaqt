import { describe, expect, it } from "vitest";
import { avatarGradientFor, avatarInitial } from "@/lib/avatar";

describe("avatar fallback", () => {
  it("is stable for the same user ID and varies across identities", () => {
    expect(avatarGradientFor("customer-ali")).toBe(avatarGradientFor("customer-ali"));
    expect(avatarGradientFor("customer-ali")).not.toBe(avatarGradientFor("customer-aria"));
  });

  it("uses the first name character", () => {
    expect(avatarInitial("  علی مشتری", "09120000001")).toBe("ع");
    expect(avatarInitial("Alice", "09120000001")).toBe("A");
  });

  it("uses a phone digit when there is no name", () => {
    expect(avatarInitial("", "+98 912 000 0001")).toBe("9");
    expect(avatarInitial(null, "۰۹۱۲۰۰۰۰۰۰۱")).toBe("۰");
  });
});
