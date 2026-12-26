import { describe, expect, it } from "vitest";
import { extractOtp } from "@/lib/otp";

describe("OTP SMS extraction", () => {
  it("extracts four digits from the documented backend message", () => {
    expect(extractOtp("sarevaqt 1234 one-time-code")).toBe("1234");
  });

  it("accepts Persian digits and ignores surrounding SMS text", () => {
    expect(extractOtp("سروقت ۱۲۳۴ one-time-code")).toBe("1234");
  });

  it("does not invent a code when fewer than four digits are present", () => {
    expect(extractOtp("sarevaqt 123 one-time-code")).toBe("");
  });
});
