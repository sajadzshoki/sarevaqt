import type { BusinessMode, OnboardingRole } from "@/types/models";
import type { AdminLoginInput, AuthResult, AuthService, OtpRequest, PasswordChangeInput } from "../types";
import { apiRequest } from "../http";
import { setApiAccessToken } from "../secure-token";

type AuthApiResult = AuthResult & { accessToken?: string };

async function persistAuth(result: AuthApiResult): Promise<AuthResult> {
  if (result.accessToken) await setApiAccessToken(result.accessToken);
  return { session: result.session, isNewUser: result.isNewUser };
}

export const apiAuthService: AuthService = {
  requestOtp(phone: string): Promise<OtpRequest> {
    return apiRequest<OtpRequest>("/auth/otp/request", { method: "POST", body: { phone } });
  },

  async verifyOtp(requestId: string, code: string): Promise<AuthResult> {
    return persistAuth(await apiRequest<AuthApiResult>("/auth/otp/verify", { method: "POST", body: { requestId, code } }));
  },

  async loginWithPassword(phone: string, password: string): Promise<AuthResult> {
    return persistAuth(await apiRequest<AuthApiResult>("/auth/password/login", { method: "POST", body: { phone, password } }));
  },

  async loginAdmin(input: AdminLoginInput): Promise<AuthResult> {
    return persistAuth(await apiRequest<AuthApiResult>("/auth/admin/login", { method: "POST", body: input }));
  },

  async completeOnboarding(
    phone: string,
    role: OnboardingRole,
    businessMode?: BusinessMode,
    referralCode?: string,
  ): Promise<AuthResult> {
    return persistAuth(await apiRequest<AuthApiResult>("/auth/onboarding", {
      method: "POST",
      body: { phone, role, businessMode, referralCode },
    }));
  },

  requestPasswordOtp(phone: string): Promise<OtpRequest> {
    return apiRequest<OtpRequest>("/auth/password/otp", { method: "POST", body: { phone } });
  },

  async setPassword(input: PasswordChangeInput): Promise<void> {
    await apiRequest<unknown>("/auth/password", { method: "POST", body: input });
  },

  async logout(): Promise<void> {
    try {
      await apiRequest<unknown>("/auth/logout", { method: "POST" });
    } finally {
      await setApiAccessToken(null);
    }
  },
};
