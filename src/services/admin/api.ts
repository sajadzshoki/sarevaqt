import type { AppVersion, Booking, BusinessDetail, ContentPage, FeedbackCategory, FeedbackItem, FinancePeriod, PlatformPolicy, SupportContent } from "@/types/models";
import type {
  AdminAccount,
  AdminAccountInput,
  AdminBookingUpdate,
  AdminReview,
  AdminUserCreateInput,
  AnnouncementInput,
  HomeBanner,
  AdminBusinessCreateInput,
  AdminBusinessUpdate,
  AdminCategoryInput,
  AdminContentPageInput,
  AdminAppVersionInput,
  AdminFeedbackCategoryInput,
  AdminFeedbackUpdate,
  AdminFinanceOverview,
  AdminLocationData,
  AdminLocationInput,
  AdminService,
  AdminUserUpdate,
  RecordSettlementInput,
  ReverseSettlementInput,
} from "../types";
import type { AdminActivityEntry, AdminSettlementOverview, AdminUser, Category, FoundingOverview } from "@/types/models";
import type { NotificationItem } from "@/lib/notifications";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  if (!response.ok) throw new Error(`admin: ${response.status}`);
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const apiAdminService: AdminService = {
  getBusinesses(): Promise<BusinessDetail[]> {
    return request("/admin/businesses");
  },
  createBusiness(input: AdminBusinessCreateInput): Promise<BusinessDetail> {
    return request("/admin/businesses", { method: "POST", body: JSON.stringify(input) });
  },
  updateBusiness(businessId: string, input: AdminBusinessUpdate): Promise<BusinessDetail> {
    return request(`/admin/businesses/${encodeURIComponent(businessId)}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  },
  getActivity(): Promise<AdminActivityEntry[]> {
    return request("/admin/activity");
  },
  getUsers(): Promise<AdminUser[]> {
    return request("/admin/users");
  },
  updateUser(userId: string, input: AdminUserUpdate): Promise<AdminUser> {
    return request(`/admin/users/${encodeURIComponent(userId)}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  },
  createUser(input: AdminUserCreateInput): Promise<AdminUser> {
    return request("/admin/users", { method: "POST", body: JSON.stringify(input) });
  },
  getUserFavorites(userId: string): Promise<string[]> {
    return request(`/admin/users/${encodeURIComponent(userId)}/favorites`);
  },
  getReviews(): Promise<AdminReview[]> {
    return request("/admin/reviews");
  },
  setReviewHidden(reviewId: string, hidden: boolean, reason?: string): Promise<AdminReview[]> {
    return request(`/admin/reviews/${encodeURIComponent(reviewId)}/visibility`, {
      method: "PATCH",
      body: JSON.stringify({ hidden, reason }),
    });
  },
  getNotifications(): Promise<NotificationItem[]> {
    return request("/admin/notifications");
  },
  sendAnnouncement(input: AnnouncementInput): Promise<NotificationItem[]> {
    return request("/admin/notifications/announcement", { method: "POST", body: JSON.stringify(input) });
  },
  getHomeBanner(): Promise<HomeBanner> {
    return request("/admin/home-banner");
  },
  saveHomeBanner(input: HomeBanner): Promise<HomeBanner> {
    return request("/admin/home-banner", { method: "PUT", body: JSON.stringify(input) });
  },
  getAdmins(): Promise<AdminAccount[]> {
    return request("/admin/admins");
  },
  saveAdmin(input: AdminAccountInput): Promise<AdminAccount[]> {
    return request(input.id ? `/admin/admins/${encodeURIComponent(input.id)}` : "/admin/admins", {
      method: input.id ? "PATCH" : "POST",
      body: JSON.stringify(input),
    });
  },
  getLocations(): Promise<AdminLocationData> {
    return request("/admin/locations");
  },
  saveLocation(input: AdminLocationInput): Promise<AdminLocationData> {
    return request("/admin/locations", { method: "POST", body: JSON.stringify(input) });
  },
  getCategories(): Promise<Category[]> {
    return request("/admin/categories");
  },
  saveCategory(input: AdminCategoryInput): Promise<Category[]> {
    return request(input.id ? `/admin/categories/${encodeURIComponent(input.id)}` : "/admin/categories", {
      method: input.id ? "PATCH" : "POST",
      body: JSON.stringify(input),
    });
  },
  getContentPages(): Promise<ContentPage[]> {
    return request("/admin/content");
  },
  saveContentPage(input: AdminContentPageInput): Promise<ContentPage[]> {
    return request(`/admin/content/${encodeURIComponent(input.id)}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  },
  getSupport(): Promise<SupportContent> {
    return request("/admin/support");
  },
  saveSupport(input: SupportContent): Promise<SupportContent> {
    return request("/admin/support", { method: "PUT", body: JSON.stringify(input) });
  },
  getAppVersions(): Promise<AppVersion[]> {
    return request("/admin/app-versions");
  },
  saveAppVersion(input: AdminAppVersionInput): Promise<AppVersion[]> {
    return request(input.id ? `/admin/app-versions/${encodeURIComponent(input.id)}` : "/admin/app-versions", {
      method: input.id ? "PATCH" : "POST",
      body: JSON.stringify(input),
    });
  },
  getFeedbackCategories(): Promise<FeedbackCategory[]> {
    return request("/admin/feedback/categories");
  },
  saveFeedbackCategory(input: AdminFeedbackCategoryInput): Promise<FeedbackCategory[]> {
    return request(`/admin/feedback/categories/${encodeURIComponent(input.id)}`, { method: "PATCH", body: JSON.stringify(input) });
  },
  getFeedback(): Promise<FeedbackItem[]> {
    return request("/admin/feedback");
  },
  updateFeedback(feedbackId: string, input: AdminFeedbackUpdate): Promise<FeedbackItem> {
    return request(`/admin/feedback/${encodeURIComponent(feedbackId)}`, { method: "PATCH", body: JSON.stringify(input) });
  },
  getBookings(): Promise<Booking[]> {
    return request("/admin/bookings");
  },
  updateBooking(businessId: string, bookingId: string, input: AdminBookingUpdate): Promise<Booking> {
    return request(`/admin/bookings/${encodeURIComponent(bookingId)}`, {
      method: "PATCH",
      body: JSON.stringify({ businessId, ...input }),
    });
  },
  updateBookingStatus(businessId: string, bookingId: string, status: Booking["status"]): Promise<Booking> {
    return request(`/admin/bookings/${encodeURIComponent(bookingId)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ businessId, status }),
    });
  },
  getFinance(period: FinancePeriod = "month"): Promise<AdminFinanceOverview> {
    return request(`/admin/finance?period=${encodeURIComponent(period)}`);
  },
  getSettlements(): Promise<AdminSettlementOverview> {
    return request("/admin/settlements");
  },
  recordSettlement(input: RecordSettlementInput): Promise<AdminSettlementOverview> {
    return request("/admin/settlements", { method: "POST", body: JSON.stringify(input) });
  },
  reverseSettlement(input: ReverseSettlementInput): Promise<AdminSettlementOverview> {
    return request(`/admin/settlements/${encodeURIComponent(input.settlementId)}/reversal`, {
      method: "POST",
      body: JSON.stringify({ reason: input.reason }),
    });
  },
  getFoundingStats(): Promise<FoundingOverview> {
    return request("/admin/founding");
  },
  getPolicy(): Promise<PlatformPolicy> {
    return request("/admin/policy");
  },
  updatePolicy(patch: Partial<PlatformPolicy>): Promise<PlatformPolicy> {
    return request("/admin/policy", { method: "PATCH", body: JSON.stringify(patch) });
  },
};
