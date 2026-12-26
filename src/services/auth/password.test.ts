import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockAuthService } from "./mock";
import { findMockAccountByPhone } from "@/mocks/authAccounts";
import { writeJson } from "@/mocks/store";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
  writeJson("now", "2025-12-10T09:41:00+03:30");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("password OTP contract", () => {
  it("sets a password only with a valid same-request OTP", async () => {
    const request = await mockAuthService.requestPasswordOtp("09120000001");
    await expect(async () => mockAuthService.setPassword({
      phone: "09120000001", requestId: request.requestId, code: "0000", password: "first-password",
    })).rejects.toThrow("auth: invalid_otp");
    await mockAuthService.setPassword({
      phone: "09120000001", requestId: request.requestId, code: request.demoCode ?? "1234", password: "first-password",
    });
    expect(findMockAccountByPhone("09120000001")?.password).toBe("first-password");
  });

  it("requires the current password when changing an existing password", async () => {
    const first = await mockAuthService.requestPasswordOtp("09120000001");
    await mockAuthService.setPassword({
      phone: "09120000001", requestId: first.requestId, code: first.demoCode ?? "1234", password: "first-password",
    });
    const second = await mockAuthService.requestPasswordOtp("09120000001");
    await expect(async () => mockAuthService.setPassword({
      phone: "09120000001", requestId: second.requestId, code: second.demoCode ?? "1234",
      password: "second-password", currentPassword: "wrong",
    })).rejects.toThrow("auth: invalid_credentials");
    await mockAuthService.setPassword({
      phone: "09120000001", requestId: second.requestId, code: second.demoCode ?? "1234",
      password: "second-password", currentPassword: "first-password",
    });
    expect(findMockAccountByPhone("09120000001")?.password).toBe("second-password");
  });
});
