import { describe, expect, it } from "vitest";
import { loginPath, safeReturnTo } from "./routes";

describe("post-auth return targets", () => {
  it("preserves the current path and query through the login URL", () => {
    const returnTo = "/search?cityId=tehran&category=health";
    expect(safeReturnTo(returnTo)).toBe(returnTo);
    expect(loginPath(returnTo)).toBe("/auth/login?returnTo=%2Fsearch%3FcityId%3Dtehran%26category%3Dhealth");
  });

  it("rejects external and auth redirect targets", () => {
    expect(safeReturnTo("https://example.com")).toBe("/");
    expect(safeReturnTo("//example.com")).toBe("/");
    expect(safeReturnTo("/auth/login")).toBe("/");
  });
});
