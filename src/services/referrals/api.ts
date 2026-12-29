import type {
  AdminReferralCount,
  AdminReferralCoupons,
  AdminReferralFilters,
  AdminReferralRecord,
  BusinessReferralInfo,
  MyReferralInvite,
  ReferralApplyResult,
  ReferralPreview,
  ReferralService,
} from "../types";
import { apiRequest } from "../http";

/**
 * API contract for referrals (REF-1, D137). The server owns the code
 * directory, the entry rules (once, pre-first-booking, no self-referral) and
 * every count; the client never assigns codes. Rule failures are returned as
 * a 200 `{ ok: false, reason }` so an invalid code can show a clear message
 * without ever looking like a login failure.
 */
export const apiReferralService: ReferralService = {
  previewCode(code: string): Promise<ReferralPreview> {
    return apiRequest<ReferralPreview>("/referrals/preview", { method: "POST", body: { code } });
  },

  applyCode(code: string): Promise<ReferralApplyResult> {
    return apiRequest<ReferralApplyResult>("/referrals/apply", { method: "POST", body: { code } });
  },

  getMine(): Promise<MyReferralInvite> {
    return apiRequest<MyReferralInvite>("/referrals/mine");
  },

  getForBusiness(businessId: string): Promise<BusinessReferralInfo> {
    return apiRequest<BusinessReferralInfo>(`/referrals/business/${encodeURIComponent(businessId)}`);
  },

  listAdmin(filters: AdminReferralFilters = {}): Promise<AdminReferralRecord[]> {
    const params = new URLSearchParams();
    if (filters.status && filters.status !== "all") params.set("status", filters.status);
    if (filters.referrerKind && filters.referrerKind !== "all") params.set("kind", filters.referrerKind);
    if (filters.query) params.set("q", filters.query);
    const query = params.toString();
    return apiRequest<AdminReferralRecord[]>(`/referrals/admin${query ? `?${query}` : ""}`);
  },

  listAdminCounts(): Promise<AdminReferralCount[]> {
    return apiRequest<AdminReferralCount[]>("/referrals/admin/counts");
  },

  getAdminCoupons(): Promise<AdminReferralCoupons> {
    return apiRequest<AdminReferralCoupons>("/referrals/admin/coupons");
  },
};
