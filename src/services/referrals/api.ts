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

/**
 * API contract for referrals (REF-1, D137). The server owns the code
 * directory, the entry rules (once, pre-first-booking, no self-referral) and
 * every count; the client never assigns codes. Rule failures are returned as
 * a 200 `{ ok: false, reason }` so an invalid code can show a clear message
 * without ever looking like a login failure.
 */
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  if (!response.ok) throw new Error(`referrals: ${response.status}`);
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const apiReferralService: ReferralService = {
  previewCode(code: string): Promise<ReferralPreview> {
    return request<ReferralPreview>("/referrals/preview", {
      method: "POST",
      body: JSON.stringify({ code }),
    });
  },

  applyCode(code: string): Promise<ReferralApplyResult> {
    return request<ReferralApplyResult>("/referrals/apply", {
      method: "POST",
      body: JSON.stringify({ code }),
    });
  },

  getMine(): Promise<MyReferralInvite> {
    return request<MyReferralInvite>("/referrals/mine");
  },

  getForBusiness(businessId: string): Promise<BusinessReferralInfo> {
    return request<BusinessReferralInfo>(`/referrals/business/${encodeURIComponent(businessId)}`);
  },

  listAdmin(filters: AdminReferralFilters = {}): Promise<AdminReferralRecord[]> {
    const params = new URLSearchParams();
    if (filters.status && filters.status !== "all") params.set("status", filters.status);
    if (filters.referrerKind && filters.referrerKind !== "all") params.set("kind", filters.referrerKind);
    if (filters.query) params.set("q", filters.query);
    const query = params.toString();
    return request<AdminReferralRecord[]>(`/referrals/admin${query ? `?${query}` : ""}`);
  },

  listAdminCounts(): Promise<AdminReferralCount[]> {
    return request<AdminReferralCount[]>("/referrals/admin/counts");
  },

  getAdminCoupons(): Promise<AdminReferralCoupons> {
    return request<AdminReferralCoupons>("/referrals/admin/coupons");
  },
};
