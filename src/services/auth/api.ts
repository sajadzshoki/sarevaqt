import type { BusinessMode, OnboardingRole } from "@/types/models";
import type { AdminLoginInput, AuthResult, AuthService, OtpRequest, PasswordChangeInput } from "../types";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  if (!response.ok) throw new Error(`auth: ${response.status}`);
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const apiAuthService: AuthService = {
  requestOtp(phone: string): Promise<OtpRequest> {
    return request<OtpRequest>("/auth/otp/request", {
      method: "POST",
      body: JSON.stringify({ phone }),
    });
  },

  verifyOtp(requestId: string, code: string): Promise<AuthResult> {
    return request<AuthResult>("/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({ requestId, code }),
    });
  },

  loginWithPassword(phone: string, password: string): Promise<AuthResult> {
    return request<AuthResult>("/auth/password/login", {
      method: "POST",
      body: JSON.stringify({ phone, password }),
    });
  },

  loginAdmin(input: AdminLoginInput): Promise<AuthResult> {
    return request<AuthResult>("/auth/admin/login", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  completeOnboarding(
    phone: string,
    role: OnboardingRole,
    businessMode?: BusinessMode,
    referralCode?: string,
  ): Promise<AuthResult> {
    return request<AuthResult>("/auth/onboarding", {
      method: "POST",
      body: JSON.stringify({ phone, role, businessMode, referralCode }),
    });
  },

  requestPasswordOtp(phone: string): Promise<OtpRequest> {
    return request<OtpRequest>("/auth/password/otp", {
      method: "POST",
      body: JSON.stringify({ phone }),
    });
  },

  async setPassword(input: PasswordChangeInput): Promise<void> {
    await request<unknown>("/auth/password", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async logout(): Promise<void> {
    const response = await fetch("/api/auth/logout", { method: "POST" });
    if (!response.ok) throw new Error(`auth: ${response.status}`);
  },
};
