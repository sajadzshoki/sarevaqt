import type { BusinessMode, OnboardingRole } from "@/types/models";
import type { AdminLoginInput, AuthResult, AuthService, OtpRequest, PasswordChangeInput } from "../types";
import { apiRequest } from "../http";

export const apiAuthService: AuthService = {
  requestOtp(phone: string): Promise<OtpRequest> {
    return apiRequest<OtpRequest>("/auth/otp/request", { method: "POST", body: { phone } });
  },

  verifyOtp(requestId: string, code: string): Promise<AuthResult> {
    return apiRequest<AuthResult>("/auth/otp/verify", { method: "POST", body: { requestId, code } });
  },

  loginWithPassword(phone: string, password: string): Promise<AuthResult> {
    return apiRequest<AuthResult>("/auth/password/login", { method: "POST", body: { phone, password } });
  },

  loginAdmin(input: AdminLoginInput): Promise<AuthResult> {
    return apiRequest<AuthResult>("/auth/admin/login", { method: "POST", body: input });
  },

  completeOnboarding(
    phone: string,
    role: OnboardingRole,
    businessMode?: BusinessMode,
    referralCode?: string,
  ): Promise<AuthResult> {
    return apiRequest<AuthResult>("/auth/onboarding", {
      method: "POST",
      body: { phone, role, businessMode, referralCode },
    });
  },

  requestPasswordOtp(phone: string): Promise<OtpRequest> {
    return apiRequest<OtpRequest>("/auth/password/otp", { method: "POST", body: { phone } });
  },

  async setPassword(input: PasswordChangeInput): Promise<void> {
    await apiRequest<unknown>("/auth/password", { method: "POST", body: input });
  },

  async logout(): Promise<void> {
    await apiRequest<unknown>("/auth/logout", { method: "POST" });
  },
};
