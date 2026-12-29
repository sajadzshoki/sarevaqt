import { afterEach, describe, expect, it, vi } from "vitest";
import { apiRequest, apiUrl } from "./http";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("shared API client", () => {
  it("prefixes /api and keeps an absolute base URL empty by default", () => {
    expect(apiUrl("/home?cityId=tehran")).toBe("/api/home?cityId=tehran");
    expect(apiUrl("/api/me")).toBe("/api/me");
  });

  it("sends credentials and maps { error.code } onto Error.message", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: false,
      status: 401,
      text: async () => JSON.stringify({ error: { code: "auth: invalid_otp", message: "bad" } }),
    }));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("document", { cookie: "csrf=test-csrf" });

    await expect(apiRequest("/auth/otp/verify", { method: "POST", body: { requestId: "r", code: "0000" } }))
      .rejects.toThrow("auth: invalid_otp");
    expect(fetchMock).toHaveBeenCalledWith("/api/auth/otp/verify", expect.objectContaining({
      method: "POST",
      credentials: "include",
    }));
  });

  it("returns null for optional 404 lookups", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 404, text: async () => "" })));
    await expect(apiRequest("/businesses/missing", { nullOn404: true })).resolves.toBeNull();
  });
});
