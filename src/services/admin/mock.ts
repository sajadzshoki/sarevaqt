import { findBusinessDetail, listBusinessDetails } from "@/mocks/businessDirectory";
import { readBookings, writeBookings } from "@/mocks/bookingStore";
import { readAdminActivity, readAdminBookings, appendAdminActivity, writeAdminBookingOverride } from "@/mocks/adminDataStore";
import { listMockAccounts, saveMockAccount, type MockAccount } from "@/mocks/authAccounts";
import businessReviewsJson from "@/mocks/business-reviews.json";
import { readReviewModeration, readStoredReviews, writeReviewModeration } from "@/mocks/reviewStore";
import { invalidateReviewCache } from "@/lib/reviewCache";
import { readJson } from "@/mocks/store";
import { readHomeBanner, writeHomeBanner } from "@/mocks/homeBannerStore";
import { readAdminCategories, readAdminLocations, readAdminUsers, writeAdminCategories, writeAdminLocations } from "@/mocks/adminStore";
import { readContentPages, writeContentPage } from "@/mocks/contentStore";
import { readSupportContent, writeSupportContent } from "@/mocks/supportStore";
import { readAppVersions, writeAppVersions } from "@/mocks/releaseStore";
import { readFeedbackCategories, readFeedbackItems, writeFeedbackCategories, writeFeedbackItem } from "@/mocks/feedbackStore";
import { writeBusinessDetail, writeCustomBusiness } from "@/mocks/businessStore";
import { appendLedgerEntries, ensureLedgerForBookings } from "@/mocks/ledgerStore";
import {
  pendingSettlementRequest,
  readSettlementRequests,
  readSettlements,
  readSettlementReversals,
  writeSettlementRequests,
  writeSettlements,
  writeSettlementReversals,
} from "@/mocks/settlementStore";
import { adminSettlementOverview } from "../settlement/shared";
import { eligibleSettlementRows, settlementRowsTotal } from "@/lib/settlement";
import { readPolicy, writePolicy } from "@/mocks/policyStore";
import { readScenario, scenarioNow } from "@/mocks/scenario";
import { commissionRateForBusiness } from "@/lib/booking";
import { categoryImageUrl, categoryTones } from "@/lib/categoryArtwork";
import { businessStatus } from "@/lib/businessStatus";
import { assignFoundingPlace, foundingSettingsFor } from "@/lib/founding";
import { ensureFoundingBackfill, readFoundingRecords, writeFoundingRecords } from "@/mocks/foundingStore";
import { listAllNotifications, publishAnnouncement, publishBusinessStatusNotification, updateCategoryChangeNotifications } from "@/lib/notifications";
import { pendingCategoryChange, replacePendingCategoryChanges, reviewCategoryChange } from "@/mocks/categoryChangeStore";
import { refundLedgerEntries, summarizeLedger as summarizeLedgerEntries } from "@/lib/ledger";
import { applyReferralBookingEffects } from "@/mocks/referralEffects";
import { applyBookingTransition, findAvailableBookingSlot } from "@/lib/bookingOperations";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import { invalidateBusinessCache } from "@/lib/businessCache";
import { invalidateHomeCache } from "@/lib/homeCache";
import type {
  AdminAccess,
  AdminUser,
  AdminActivityEntry,
  BusinessReview,
  Booking,
  BusinessDetail,
  CancellationPolicy,
  Category,
  ContentPage,
  FoundingOverview,
  AppVersion,
  FeedbackCategory,
  FeedbackItem,
  CategoryIcon,
  FinancePeriod,
  PlatformPolicy,
  Role,
  SettlementRecord,
  SettlementReversalRecord,
  SupportContent,
} from "@/types/models";
import type {
  AdminAccount,
  AdminAccountInput,
  AdminBookingUpdate,
  AdminReview,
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
  AdminUserCreateInput,
  AdminUserUpdate,
  AnnouncementInput,
  HomeBanner,
  MaybePromise,
  RecordSettlementInput,
  ReverseSettlementInput,
} from "../types";
import { mockBusinessManagementService, validBusinessPatch } from "../management/mock";
import { adminReady, adminSections, currentSession, presetPermissions, requireAdmin, requireAdminSection } from "./shared";

const icons: CategoryIcon[] = ["grid", "barbell", "scissors", "heart", "car"];
const roles: Role[] = ["customer", "business", "staff", "admin"];

const ready = adminReady;

function invalid(message = "admin:invalid"): never {
  throw new Error(message);
}

function validRate(value: number): boolean {
  return Number.isFinite(value) && value >= 0 && value <= 100;
}

function validateCancellationPolicy(policy: CancellationPolicy): void {
  if (!Number.isFinite(policy.freeWindowHours) || policy.freeWindowHours < 0) invalid("admin:invalid_policy");
  if (!validRate(policy.depositRefundPercent) || !validRate(policy.noShowRefundPercent)) {
    invalid("admin:invalid_policy");
  }
}

function validatePolicy(policy: PlatformPolicy): PlatformPolicy {
  validateCancellationPolicy({
    freeWindowHours: policy.cancellationFreeHours,
    depositRefundPercent: policy.depositRefundPercent,
    noShowRefundPercent: policy.noShowRefundPercent,
  });
  if (!validRate(policy.commissionRateDefault)) invalid("admin:invalid_policy");
  if (!validRate(policy.depositMinPercent) || !validRate(policy.depositMaxPercent)
    || policy.depositMinPercent > policy.depositMaxPercent) invalid("admin:invalid_policy");
  if (typeof policy.businessDocumentRequired !== "boolean") invalid("admin:invalid_policy");
  if (!Number.isInteger(policy.paymentHoldMinutes) || policy.paymentHoldMinutes < 0
    || policy.paymentHoldMinutes > 1440) invalid("admin:invalid_policy");
  if (!Number.isInteger(policy.depositMinFixed) || !Number.isInteger(policy.depositMaxFixed)
    || policy.depositMinFixed < 0 || policy.depositMaxFixed < 0
    || policy.depositMinFixed > policy.depositMaxFixed) invalid("admin:invalid_policy");
  if (policy.referralRewardsEnabled !== undefined && typeof policy.referralRewardsEnabled !== "boolean") invalid("admin:invalid_policy");
  if (policy.referralDiscountPercent !== undefined
    && (!Number.isFinite(policy.referralDiscountPercent) || policy.referralDiscountPercent < 0 || policy.referralDiscountPercent > 100)) invalid("admin:invalid_policy");
  if (policy.referralRequiredInvites !== undefined
    && (!Number.isInteger(policy.referralRequiredInvites) || policy.referralRequiredInvites < 1 || policy.referralRequiredInvites > 100)) invalid("admin:invalid_policy");
  if (policy.referralMaxCouponsPerUser !== undefined
    && (!Number.isInteger(policy.referralMaxCouponsPerUser) || policy.referralMaxCouponsPerUser < 0 || policy.referralMaxCouponsPerUser > 100)) invalid("admin:invalid_policy");
  if (policy.referralMaxDiscountAmount !== undefined && policy.referralMaxDiscountAmount !== null
    && (!Number.isInteger(policy.referralMaxDiscountAmount) || policy.referralMaxDiscountAmount < 0)) invalid("admin:invalid_policy");
  if (policy.referralLimitToCommission !== undefined && typeof policy.referralLimitToCommission !== "boolean") invalid("admin:invalid_policy");
  if (policy.foundingEnabled !== undefined && typeof policy.foundingEnabled !== "boolean") invalid("admin:invalid_policy");
  if (policy.foundingLimitPerCategory !== undefined
    && (!Number.isInteger(policy.foundingLimitPerCategory) || policy.foundingLimitPerCategory < 1 || policy.foundingLimitPerCategory > 10000)) invalid("admin:invalid_policy");
  return policy;
}

function settlementOverview() {
  const businesses = listBusinessDetails();
  const bookings = readAdminBookings();
  const entries = ensureLedgerForBookings(bookings);
  return adminSettlementOverview(businesses, entries, bookings);
}

function validSettlementDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function createSettlement(input: RecordSettlementInput) {
  if (!input.businessId || input.bookingIds.length === 0
    || new Set(input.bookingIds).size !== input.bookingIds.length
    || !validSettlementDate(input.settlementDate) || !input.bankReference.trim()) invalid("admin:invalid_settlement");
  const bookings = readAdminBookings();
  const entries = ensureLedgerForBookings(bookings);
  const eligible = eligibleSettlementRows(entries, bookings, readSettlements(), readSettlementReversals())
    .filter((row) => row.businessId === input.businessId);
  const eligibleBookingIds = new Set(eligible.map((row) => row.bookingId));
  const selectedBookingIds = new Set(input.bookingIds);
  if ([...selectedBookingIds].some((bookingId) => !eligibleBookingIds.has(bookingId))) {
    invalid("admin:no_eligible_settlement");
  }
  const selectedRows = eligible.filter((row) => selectedBookingIds.has(row.bookingId));
  const amount = settlementRowsTotal(selectedRows);
  if (selectedRows.length === 0 || amount <= 0) invalid("admin:no_eligible_settlement");
  const session = currentSession();
  const record: SettlementRecord = {
    id: `settlement-${Date.now()}`,
    businessId: input.businessId,
    ledgerEntryIds: selectedRows.map((row) => row.ledgerEntryId),
    amount,
    settlementDate: input.settlementDate,
    bankReference: input.bankReference.trim(),
    note: input.note?.trim() || undefined,
    createdAt: scenarioNow().toISOString(),
    createdBy: session.userId ?? "admin",
  };
  writeSettlements([...readSettlements(), record]);
  // D143: recording the external payment fulfills the business's open
  // payout request (if any) against this very settlement record.
  const pending = pendingSettlementRequest(input.businessId);
  if (pending) {
    writeSettlementRequests(readSettlementRequests().map((request) =>
      request.id === pending.id ? { ...request, status: "fulfilled" as const, settlementId: record.id } : request));
  }
  logActivity("finance", "settlement.recorded", record.id, record.businessId, {
    amount: String(record.amount),
    bankReference: record.bankReference,
  });
  return settlementOverview();
}

function reverseSettlement(input: ReverseSettlementInput) {
  if (!input.reason.trim()) invalid("admin:invalid_settlement");
  const settlements = readSettlements();
  const settlement = settlements.find((item) => item.id === input.settlementId);
  if (!settlement) invalid("admin:not_found");
  const reversals = readSettlementReversals();
  if (reversals.some((item) => item.settlementId === settlement.id)) invalid("admin:already_reversed");
  const reversal: SettlementReversalRecord = {
    id: `settlement-reversal-${Date.now()}`,
    settlementId: settlement.id,
    reason: input.reason.trim(),
    createdAt: scenarioNow().toISOString(),
    createdBy: currentSession().userId ?? "admin",
  };
  writeSettlementReversals([...reversals, reversal]);
  // D143: reversing the payment reopens the request it fulfilled.
  const requests = readSettlementRequests();
  if (requests.some((request) => request.settlementId === settlement.id)) {
    writeSettlementRequests(requests.map((request) =>
      request.settlementId === settlement.id
        ? { ...request, status: "pending" as const, settlementId: undefined }
        : request));
  }
  logActivity("finance", "settlement.reversed", reversal.id, settlement.businessId, { reason: reversal.reason });
  return settlementOverview();
}

function userPayload(account: ReturnType<typeof listMockAccounts>[number]): AdminUser {
  return {
    id: account.id,
    name: account.name,
    phone: account.phone,
    role: account.role,
    cityId: account.cityId,
    businessId: account.businessId ?? null,
    active: account.active !== false,
    createdAt: account.createdAt,
  };
}

function recordBusinessDecision(detail: BusinessDetail, action: string): void {
  const session = currentSession();
  const status = businessStatus(detail.status);
  appendAdminActivity({
    actorId: session.userId ?? "unknown",
    actorName: session.name ?? session.phone ?? session.userId ?? "admin",
    section: "businesses",
    action,
    subjectId: detail.id,
    subjectName: detail.name,
    ...(detail.rejectionReason ? { metadata: { reason: detail.rejectionReason } } : {}),
  });
  publishBusinessStatusNotification({
    business: detail,
    status,
    reason: detail.rejectionReason,
    createdAt: scenarioNow().toISOString(),
  });
}

function logActivity(
  section: string,
  action: string,
  subjectId: string,
  subjectName: string,
  metadata?: Record<string, string>,
): void {
  const session = currentSession();
  appendAdminActivity({
    actorId: session.userId ?? "unknown",
    actorName: session.name ?? session.phone ?? session.userId ?? "admin",
    section,
    action,
    subjectId,
    subjectName,
    ...(metadata ? { metadata } : {}),
  });
}

function allAdminReviews(): AdminReview[] {
  const moderation = readReviewModeration();
  const seen = new Set<string>();
  const rows: AdminReview[] = [];
  const keyOf = (review: { bookingId?: string; businessId: string; text: string }) =>
    review.bookingId ? `booking:${review.bookingId}` : `text:${review.businessId}:${review.text}`;
  for (const review of readStoredReviews()) {
    const key = keyOf(review);
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push({
      id: review.id,
      businessId: review.businessId,
      businessName: review.businessName,
      customerId: review.customerId,
      customerName: review.customerName ?? review.customerId,
      rating: review.rating,
      text: review.text,
      source: review.source,
      bookingId: review.bookingId,
      createdAt: review.createdAt,
      hidden: moderation[review.id]?.hidden === true,
      hiddenReason: moderation[review.id]?.reason,
    });
  }
  for (const seed of businessReviewsJson as BusinessReview[]) {
    const key = keyOf(seed);
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push({
      id: seed.id,
      businessId: seed.businessId,
      businessName: findBusinessDetail(seed.businessId)?.name ?? seed.businessId,
      customerId: seed.customerId,
      customerName: seed.customerName ?? seed.customerId ?? "",
      rating: seed.rating,
      text: seed.text,
      source: seed.source,
      bookingId: seed.bookingId,
      createdAt: seed.createdAt,
      hidden: moderation[seed.id]?.hidden === true,
      hiddenReason: moderation[seed.id]?.reason,
    });
  }
  return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function adminAccountPayload(account: MockAccount): AdminAccount {
  return {
    id: account.id,
    name: account.name,
    phone: account.phone,
    adminRole: account.adminRole,
    active: account.active !== false,
    permissions: account.adminPermissions ?? presetPermissions(account.adminRole ?? "super_admin"),
    createdAt: account.createdAt,
  };
}

function isActiveSuperAdmin(account: MockAccount): boolean {
  if (account.role !== "admin" || account.active === false) return false;
  if (!account.adminPermissions) return true;
  return adminSections.every((section) => account.adminPermissions?.[section] === "edit");
}

export const mockAdminService: AdminService = {
  getBusinesses(): MaybePromise<BusinessDetail[]> {
    return ready(() => {
      if (readScenario() === "empty") return [];
      const records = ensureFoundingBackfill();
      const ranks = new Map(records.map((record) => [record.businessId, record.rank]));
      // foundingRank exists only on this admin projection (D144), never publicly.
      return listBusinessDetails().map((business) => ({
        ...business,
        foundingRank: ranks.get(business.id),
      }));
    }, "businesses", "view");
  },

  createBusiness(input: AdminBusinessCreateInput): MaybePromise<BusinessDetail> {
    return ready(() => {
      const owner = listMockAccounts().find((account) => account.id === input.ownerId);
      if (!owner || owner.role !== "business") invalid("admin:invalid_owner");
      if (!input.name.trim() || !input.category.trim() || !input.address.trim()) invalid("admin:invalid_business");
      if (listBusinessDetails().some((business) => business.ownerId === input.ownerId)) invalid("admin:owner_exists");
      const id = `business-${Date.now()}`;
      const base: BusinessDetail = {
        id,
        ownerId: input.ownerId,
        name: input.name.trim(),
        category: input.category.trim(),
        address: input.address.trim(),
        addressText: input.addressText?.trim() || input.address.trim(),
        mapPin: input.mapPin?.trim() || input.address.trim(),
        phone: input.phone?.trim() || owner.phone,
        provinceId: input.provinceId,
        cityId: input.cityId ?? "tehran",
        neighborhoodId: input.neighborhoodId,
        lat: input.lat ?? undefined,
        lng: input.lng ?? undefined,
        rating: 0,
        reviewCount: 0,
        distanceKm: 0,
        isVerified: false,
        isOpen: true,
        gallery: {
          coverUrl: input.gallery?.coverUrl || "/media/businesses/aria-cover.jpg",
          count: input.gallery?.images?.length ?? 1,
          images: input.gallery?.images ?? [input.gallery?.coverUrl || "/media/businesses/aria-cover.jpg"],
        },
        about: input.about?.trim() ?? "",
        serviceCount: 0,
        services: [],
        amenities: (input.mode ?? "booking") === "booking" ? ["online_booking"] : [],
        mode: input.mode ?? "booking",
        status: "approved",
        bookingHorizonDays: 30,
        scheduleRules: [],
        staff: [],
        bookings: [],
        reviews: [],
        createdAt: scenarioNow().toISOString(),
        updatedAt: scenarioNow().toISOString(),
        approvedAt: scenarioNow().toISOString(),
        approvedBy: currentSession().userId ?? undefined,
      };
      const detail = validBusinessPatch(base, input);
      writeCustomBusiness(detail);
      // D144: newly created businesses are approved inline, so the founding
      // place is assigned in the same write transaction (never on backfill).
      const founding = assignFoundingPlace(
        readFoundingRecords(),
        detail,
        foundingSettingsFor(readPolicy()),
        scenarioNow().toISOString(),
      );
      if (founding.record) writeFoundingRecords(founding.records);
      invalidateBusinessCache();
      invalidateHomeCache();
      recordBusinessDecision(detail, "business.approved");
      return detail;
    }, "businesses", "edit");
  },

  updateBusiness(businessId: string, input: AdminBusinessUpdate): MaybePromise<BusinessDetail> {
    return ready(() => {
      const current = findBusinessDetail(businessId);
      if (!current) invalid("admin:not_found");
      const patched = validBusinessPatch(current, input);
      const previousStatus = businessStatus(current.status);
      const status = input.status === undefined ? previousStatus : input.status;
      if (!['pending', 'approved', 'rejected', 'suspended'].includes(status)) invalid("admin:invalid_status");
      const rejectionReason = status === "rejected"
        ? (input.rejectionReason?.trim() || current.rejectionReason?.trim() || "")
        : undefined;
      if (status === "rejected" && !rejectionReason) invalid("admin:rejection_reason_required");
      const override = input.commissionRateOverride === undefined
        ? current.commissionRateOverride
        : input.commissionRateOverride ?? undefined;
      if (override != null && !validRate(override)) invalid("admin:invalid_commission");
      if ((current.mode ?? "booking") === "showcase" && override != null) invalid("admin:invalid_commission");
      const cancellationPolicy = input.cancellationPolicy === undefined
        ? current.cancellationPolicy
        : input.cancellationPolicy ?? undefined;
      if (cancellationPolicy) validateCancellationPolicy(cancellationPolicy);
      const gallery = input.gallery ? {
        coverUrl: input.gallery.coverUrl,
        count: input.gallery.images?.length ?? 1,
        images: input.gallery.images ?? [input.gallery.coverUrl],
      } : current.gallery;
      const session = currentSession();
      const updated: BusinessDetail = {
        ...patched,
        status,
        rejectionReason,
        gallery,
        updatedAt: scenarioNow().toISOString(),
        ...(status === "approved" && previousStatus !== "approved" ? {
          approvedAt: scenarioNow().toISOString(),
          approvedBy: session.userId ?? undefined,
        } : {}),
        commissionRateOverride: override,
        cancellationPolicy,
        commissionRate: commissionRateForBusiness({ ...patched, commissionRateOverride: override }, readPolicy()),
      };
      writeBusinessDetail(updated);
      if (updated.category !== current.category) {
        const pending = pendingCategoryChange(businessId);
        if (pending) {
          replacePendingCategoryChanges(businessId);
          updateCategoryChangeNotifications(pending.id, "replaced");
        }
      }
      // D144: approval is the atomic assignment moment; re-approvals keep
      // the permanent record, and already-recorded founders are untouched.
      if (status === "approved" && previousStatus !== "approved") {
        const founding = assignFoundingPlace(
          readFoundingRecords(),
          updated,
          foundingSettingsFor(readPolicy()),
          scenarioNow().toISOString(),
        );
        if (founding.record) writeFoundingRecords(founding.records);
      }
      invalidateBusinessCache();
      invalidateHomeCache();
      if (status !== previousStatus || rejectionReason !== current.rejectionReason) {
        recordBusinessDecision(updated, `business.${status}`);
      } else {
        logActivity("businesses", "business.updated", updated.id, updated.name,
          updated.name !== current.name ? { name: updated.name } : undefined);
      }
      return updated;
    }, "businesses", "edit");
  },

  approveCategoryChange(requestId: string): MaybePromise<BusinessDetail> {
    return ready(() => {
      const request = reviewCategoryChange(requestId, "approved");
      const current = findBusinessDetail(request.businessId);
      if (!current) invalid("admin:not_found");
      const updated = { ...current, category: request.toCategory, updatedAt: scenarioNow().toISOString() };
      writeBusinessDetail(updated);
      updateCategoryChangeNotifications(request.id, "approved");
      logActivity("businesses", "business.category_change_approved", updated.id, updated.name, {
        from: request.fromCategory,
        to: request.toCategory,
      });
      invalidateBusinessCache();
      invalidateHomeCache();
      return updated;
    }, "businesses", "edit");
  },

  rejectCategoryChange(requestId: string, reason: string): MaybePromise<BusinessDetail> {
    return ready(() => {
      const request = reviewCategoryChange(requestId, "rejected", reason);
      const current = findBusinessDetail(request.businessId);
      if (!current) invalid("admin:not_found");
      updateCategoryChangeNotifications(request.id, "rejected", request.rejectionReason);
      logActivity("businesses", "business.category_change_rejected", current.id, current.name, {
        reason: request.rejectionReason ?? "",
        requested: request.toCategory,
      });
      return current;
    }, "businesses", "edit");
  },

  getActivity(): MaybePromise<AdminActivityEntry[]> {
    return ready(() => [...readAdminActivity()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), "activity", "view");
  },

  getUsers(): MaybePromise<AdminUser[]> {
    return ready(() => readScenario() === "empty" ? [] : readAdminUsers(), "users", "view");
  },

  updateUser(userId: string, input: AdminUserUpdate): MaybePromise<AdminUser> {
    return ready(() => {
      const account = listMockAccounts().find((item) => item.id === userId);
      if (!account) invalid("admin:not_found");
      const name = input.name?.trim() ?? account.name;
      const phone = input.phone?.trim() ?? account.phone;
      const role = input.role ?? account.role;
      if (!name || !roles.includes(role) || (phone && !isValidPhone(phone))) invalid("admin:invalid_user");
      if (phone && listMockAccounts().some((item) => item.id !== userId
        && normalizePhone(item.phone) === normalizePhone(phone))) invalid("admin:phone_exists");
      const businessId = input.businessId === undefined ? account.businessId ?? null : input.businessId;
      if (businessId && !findBusinessDetail(businessId)) invalid("admin:invalid_business");
      const session = currentSession();
      if (account.id === session.userId && (input.active === false || (input.role != null && input.role !== "admin"))) {
        invalid("admin:self_protected");
      }
      const updated = {
        ...account,
        name,
        phone,
        role,
        cityId: input.cityId ?? account.cityId,
        businessId,
        active: input.active ?? account.active ?? true,
      };
      saveMockAccount(updated);
      invalidateHomeCache();
      logActivity("users", input.active === false ? "user.blocked" : "user.updated", updated.id, updated.name);
      return userPayload(updated);
    }, "users", "edit");
  },

  getLocations(): MaybePromise<AdminLocationData> {
    return ready(() => readScenario() === "empty"
      ? { provinces: [], cities: [], neighborhoods: [] }
      : readAdminLocations(), "locations", "view");
  },

  saveLocation(input: AdminLocationInput): MaybePromise<AdminLocationData> {
    return ready(() => {
      const name = input.name.trim();
      if (!name) invalid();
      const current = readAdminLocations();
      if (input.kind === "province") {
        const existing = input.id ? current.provinces.find((item) => item.id === input.id) : undefined;
        if (input.id && !existing) invalid("admin:not_found");
        const province = { id: existing?.id ?? `province-${Date.now()}`, name, active: input.active ?? existing?.active ?? true };
        writeAdminLocations({
          ...current,
          provinces: input.id
            ? current.provinces.map((item) => item.id === province.id ? province : item)
            : [...current.provinces, province],
        });
      } else if (input.kind === "city") {
        const provinceId = input.provinceId ?? current.cities.find((item) => item.id === input.id)?.provinceId;
        if (!provinceId || !current.provinces.some((item) => item.id === provinceId)) invalid("admin:invalid_location");
        const existing = input.id ? current.cities.find((item) => item.id === input.id) : undefined;
        if (input.id && !existing) invalid("admin:not_found");
        const city = { id: existing?.id ?? `city-${Date.now()}`, name, provinceId, active: input.active ?? existing?.active ?? true };
        writeAdminLocations({
          ...current,
          cities: input.id
            ? current.cities.map((item) => item.id === city.id ? city : item)
            : [...current.cities, city],
        });
      } else {
        const cityId = input.cityId ?? current.neighborhoods.find((item) => item.id === input.id)?.cityId;
        if (!cityId || !current.cities.some((item) => item.id === cityId)) invalid("admin:invalid_location");
        const existing = input.id ? current.neighborhoods.find((item) => item.id === input.id) : undefined;
        if (input.id && !existing) invalid("admin:not_found");
        const neighborhood = { id: existing?.id ?? `neighborhood-${Date.now()}`, name, cityId, active: input.active ?? existing?.active ?? true };
        writeAdminLocations({
          ...current,
          neighborhoods: input.id
            ? current.neighborhoods.map((item) => item.id === neighborhood.id ? neighborhood : item)
            : [...current.neighborhoods, neighborhood],
        });
      }
      invalidateHomeCache();
      return readAdminLocations();
    }, "locations", "edit");
  },

  getCategories(): MaybePromise<Category[]> {
    return ready(() => readScenario() === "empty" ? [] : readAdminCategories(), "categories", "view");
  },

  getContentPages(): MaybePromise<ContentPage[]> {
    return ready(() => readContentPages(), "content", "view");
  },

  saveContentPage(input: AdminContentPageInput): MaybePromise<ContentPage[]> {
    return ready(() => {
      const page = readContentPages().find((item) => item.id === input.id);
      if (!page || !input.title.trim() || !input.markdown.trim()) invalid("admin:invalid_content");
      const next = writeContentPage({ ...page, title: input.title.trim(), markdown: input.markdown });
      const session = currentSession();
      appendAdminActivity({
        actorId: session.userId ?? "unknown",
        actorName: session.name ?? session.phone ?? session.userId ?? "admin",
        section: "content",
        action: "content.updated",
        subjectId: page.slug,
        subjectName: page.title,
      });
      return next;
    }, "content", "edit");
  },

  getSupport(): MaybePromise<SupportContent> {
    return ready(() => readSupportContent(), "content", "view");
  },

  saveSupport(input: SupportContent): MaybePromise<SupportContent> {
    return ready(() => {
      if (!input.phone.trim() || input.items.some((item) => !item.question.trim() || !item.answer.trim())) {
        invalid("admin:invalid_support");
      }
      const next = writeSupportContent(input);
      const session = currentSession();
      appendAdminActivity({
        actorId: session.userId ?? "unknown",
        actorName: session.name ?? session.phone ?? session.userId ?? "admin",
        section: "content",
        action: "support.updated",
        subjectId: "support",
        subjectName: "پشتیبانی و سوالات متداول",
      });
      return next;
    }, "content", "edit");
  },

  getAppVersions(): MaybePromise<AppVersion[]> {
    return ready(() => [...readAppVersions()].sort((a, b) => b.versionCode - a.versionCode), "app-versions", "view");
  },

  saveAppVersion(input: AdminAppVersionInput): MaybePromise<AppVersion[]> {
    return ready(() => {
      const current = readAppVersions();
      const existing = input.id ? current.find((item) => item.id === input.id) : undefined;
      if (input.id && !existing) invalid("admin:not_found");
      if (!Number.isInteger(input.versionCode) || input.versionCode <= 0
        || !input.versionName.trim() || !input.releaseNotesMarkdown.trim()
        || !["myket", "bazaar"].includes(input.platform)) invalid("admin:invalid_version");
      try {
        const url = new URL(input.storeUrl);
        if (url.protocol !== "https:") invalid("admin:invalid_version");
      } catch {
        invalid("admin:invalid_version");
      }
      if (current.some((item) => item.id !== input.id && item.platform === input.platform && item.versionCode === input.versionCode)) {
        invalid("admin:version_exists");
      }
      const now = scenarioNow().toISOString();
      const version: AppVersion = {
        id: existing?.id ?? `version-${Date.now()}`,
        versionCode: input.versionCode,
        versionName: input.versionName.trim(),
        releaseNotesMarkdown: input.releaseNotesMarkdown,
        platform: input.platform,
        storeUrl: input.storeUrl.trim(),
        mandatory: input.mandatory,
        published: input.published,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      const next = writeAppVersions(input.id
        ? current.map((item) => item.id === version.id ? version : item)
        : [...current, version]);
      const session = currentSession();
      appendAdminActivity({
        actorId: session.userId ?? "unknown",
        actorName: session.name ?? session.phone ?? session.userId ?? "admin",
        section: "app-versions",
        action: "appVersion.saved",
        subjectId: version.id,
        subjectName: `${version.platform} ${version.versionName}`,
      });
      return next;
    }, "app-versions", "edit");
  },

  getFeedbackCategories(): MaybePromise<FeedbackCategory[]> {
    return ready(() => readFeedbackCategories(), "feedback", "view");
  },

  saveFeedbackCategory(input: AdminFeedbackCategoryInput): MaybePromise<FeedbackCategory[]> {
    return ready(() => {
      const current = readFeedbackCategories();
      const existing = current.find((item) => item.id === input.id);
      if (!existing || !input.name.trim()) invalid("admin:invalid_feedback_category");
      const next = writeFeedbackCategories(current.map((item) => item.id === input.id
        ? { ...item, name: input.name.trim(), active: input.active } : item));
      const session = currentSession();
      appendAdminActivity({
        actorId: session.userId ?? "unknown", actorName: session.name ?? session.phone ?? session.userId ?? "admin",
        section: "feedback", action: "feedbackCategory.updated", subjectId: existing.id, subjectName: existing.name,
      });
      return next;
    }, "feedback", "edit");
  },

  getFeedback(): MaybePromise<FeedbackItem[]> {
    return ready(() => [...readFeedbackItems()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), "feedback", "view");
  },

  updateFeedback(feedbackId: string, input: AdminFeedbackUpdate): MaybePromise<FeedbackItem> {
    return ready(() => {
      const current = readFeedbackItems();
      const existing = current.find((item) => item.id === feedbackId);
      if (!existing) invalid("admin:not_found");
      if (input.status && !["new", "reviewed", "done"].includes(input.status)) invalid("admin:invalid_feedback");
      const updated: FeedbackItem = {
        ...existing,
        status: input.status ?? existing.status,
        internalNote: input.internalNote === undefined ? existing.internalNote ?? "" : input.internalNote.trim(),
        updatedAt: scenarioNow().toISOString(),
      };
      writeFeedbackItem(updated);
      const session = currentSession();
      appendAdminActivity({
        actorId: session.userId ?? "unknown", actorName: session.name ?? session.phone ?? session.userId ?? "admin",
        section: "feedback", action: "feedback.updated", subjectId: updated.id, subjectName: updated.userName,
      });
      return updated;
    }, "feedback", "edit");
  },

  saveCategory(input: AdminCategoryInput): MaybePromise<Category[]> {
    return ready(() => {
      const name = input.name.trim();
      const current = readAdminCategories();
      const existing = input.id ? current.find((item) => item.id === input.id) : undefined;
      const sortOrder = input.sortOrder ?? existing?.sortOrder ?? Math.max(0, ...current.map((item) => item.sortOrder ?? 0)) + 1;
      if (!name || !icons.includes(input.icon) || !Number.isInteger(sortOrder) || sortOrder < 0) invalid("admin:invalid_category");
      if (input.id && !existing) invalid("admin:not_found");
      const category: Category = {
        id: existing?.id ?? `category-${Date.now()}`,
        name,
        icon: input.icon,
        imageUrl: input.imageUrl ?? (existing?.icon === input.icon ? existing.imageUrl : undefined) ?? categoryImageUrl(input.icon),
        active: input.active ?? existing?.active ?? true,
        sortOrder,
        showOnHome: input.showOnHome ?? existing?.showOnHome ?? true,
        tone: existing?.tone ?? categoryTones[input.icon],
      };
      const categories = input.id
        ? current.map((item) => item.id === category.id ? category : item)
        : [...current, category];
      writeAdminCategories(categories);
      invalidateHomeCache();
      const session = currentSession();
      appendAdminActivity({
        actorId: session.userId ?? "unknown", actorName: session.name ?? session.phone ?? session.userId ?? "admin",
        section: "categories", action: input.id ? "category.updated" : "category.created", subjectId: category.id, subjectName: category.name,
      });
      return readAdminCategories();
    }, "categories", "edit");
  },

  getBookings(): MaybePromise<Booking[]> {
    return ready(() => readScenario() === "empty"
      ? []
      : [...readAdminBookings()].sort((a, b) => b.startsAt.localeCompare(a.startsAt)), "bookings", "view");
  },

  updateBooking(businessId: string, bookingId: string, input: AdminBookingUpdate): MaybePromise<Booking> {
    requireAdmin();
    return ready(() => {
      const stored = readBookings();
      const allBookings = readAdminBookings();
      const booking = allBookings.find((item) => item.id === bookingId && item.businessId === businessId);
      const detail = findBusinessDetail(businessId);
      if (!booking || !detail) invalid("admin:not_found");
      const startsAt = input.startsAt ?? booking.startsAt;
      if (Number.isNaN(new Date(startsAt).getTime())) invalid("admin:invalid_booking");
      const customerName = input.customerName?.trim() ?? booking.customerName ?? booking.customerId;
      if (!customerName) invalid("admin:invalid_booking");
      const customerPhone = input.customerPhone === undefined
        ? booking.customerPhone
        : input.customerPhone?.trim() || undefined;
      if (customerPhone && !isValidPhone(customerPhone)) invalid("admin:invalid_phone");
      const staffId = input.staffId === undefined ? booking.staffId : input.staffId ?? undefined;
      if (staffId && !detail.staff?.some((member) => member.id === staffId && member.active)) {
        invalid("admin:invalid_staff");
      }
      let nextStartsAt = startsAt;
      let nextEndsAt = booking.endsAt;
      if (startsAt !== booking.startsAt || staffId !== booking.staffId) {
        const services = booking.items.length > 0
          ? booking.items.map((item) => item.serviceSnapshot)
          : [booking.serviceSnapshot];
        const slot = findAvailableBookingSlot({
          business: detail,
          services,
          startsAt,
          staffId,
          serverTime: scenarioNow(),
          bookings: allBookings.filter((item) => item.id !== booking.id),
        });
        if (!slot) invalid("booking:slot_unavailable");
        nextStartsAt = slot.startsAt;
        nextEndsAt = slot.endsAt;
      }
      const patched: Booking = {
        ...booking,
        startsAt: nextStartsAt,
        endsAt: nextEndsAt,
        customerName,
        customerPhone,
        staffId,
      };
      const status = input.status ?? booking.status;
      const transitioned = status === booking.status
        ? patched
        : applyBookingTransition(booking, status, "business", scenarioNow());
      const updated: Booking = {
        ...transitioned,
        startsAt: nextStartsAt,
        endsAt: nextEndsAt,
        customerName,
        customerPhone,
        staffId,
      };
      if (booking.id.startsWith("admin-booking-")) writeAdminBookingOverride(updated);
      else writeBookings(stored.some((item) => item.id === booking.id)
        ? stored.map((item) => item.id === booking.id ? updated : item)
        : [...stored, updated]);
      if (status !== booking.status && (status === "cancelled" || status === "no_show")) {
        appendLedgerEntries(refundLedgerEntries(updated, updated.refundedAmount ?? 0, scenarioNow().toISOString()));
      }
      if (status !== booking.status) {
        applyReferralBookingEffects(booking, updated, scenarioNow().toISOString());
      }
      invalidateBusinessCache();
      invalidateHomeCache();
      if (status !== booking.status) {
        logActivity("bookings", `booking.status.${status}`, updated.id, updated.businessName);
      }
      return updated;
    }, "bookings", "edit");
  },

  updateBookingStatus(businessId: string, bookingId: string, status: Booking["status"]): MaybePromise<Booking> {
    requireAdminSection("bookings", "edit");
    return mockBusinessManagementService.updateBookingStatus(businessId, bookingId, status);
  },

  getFinance(period: FinancePeriod = "month"): MaybePromise<AdminFinanceOverview> {
    return ready(() => {
      const serverTime = scenarioNow().toISOString();
      if (readScenario() === "empty") {
        return { total: summarizeLedgerEntries([], serverTime, period), rows: [] };
      }
      const businesses = listBusinessDetails();
      const bookings = readAdminBookings();
      const entries = ensureLedgerForBookings(bookings);
      const rows = businesses.map((business) => ({
        businessId: business.id,
        businessName: business.name,
        finance: summarizeLedgerEntries(
          entries.filter((entry) => entry.businessId === business.id),
          serverTime,
          period,
        ),
      }));
      return {
        total: summarizeLedgerEntries(entries, serverTime, period),
        rows,
      };
    }, "finance", "view");
  },

  getSettlements() {
    return ready(() => settlementOverview(), "finance", "view");
  },

  async recordSettlement(input: RecordSettlementInput) {
    return ready(() => createSettlement(input), "finance", "edit");
  },

  async reverseSettlement(input: ReverseSettlementInput) {
    return ready(() => reverseSettlement(input), "finance", "edit");
  },

  createUser(input: AdminUserCreateInput): MaybePromise<AdminUser> {
    return ready(() => {
      const name = input.name.trim();
      const phone = input.phone.trim();
      if (!name || !isValidPhone(phone) || !roles.includes(input.role)) invalid("admin:invalid_user");
      if (listMockAccounts().some((item) => normalizePhone(item.phone) === normalizePhone(phone))) {
        invalid("admin:phone_exists");
      }
      if (!readAdminLocations().cities.some((city) => city.id === input.cityId)) invalid("admin:invalid_user");
      const businessId = input.businessId ?? null;
      if (businessId && !findBusinessDetail(businessId)) invalid("admin:invalid_business");
      const account: MockAccount = {
        id: `user-${Date.now()}`,
        name,
        phone,
        role: input.role,
        cityId: input.cityId,
        businessId,
        active: true,
        createdAt: scenarioNow().toISOString(),
      };
      saveMockAccount(account);
      invalidateHomeCache();
      logActivity("users", "user.created", account.id, name);
      return userPayload(account);
    }, "users", "edit");
  },

  getUserFavorites(userId: string): MaybePromise<string[]> {
    return ready(() => readJson<string[]>(`favorites:${userId}`, []), "users", "view");
  },

  getReviews(): MaybePromise<AdminReview[]> {
    return ready(() => readScenario() === "empty" ? [] : allAdminReviews(), "reviews", "view");
  },

  setReviewHidden(reviewId: string, hidden: boolean, reason?: string): MaybePromise<AdminReview[]> {
    return ready(() => {
      const review = allAdminReviews().find((item) => item.id === reviewId);
      if (!review) invalid("admin:not_found");
      if (hidden && !reason?.trim()) invalid("admin:review_reason_required");
      const moderation = readReviewModeration();
      moderation[reviewId] = hidden
        ? { hidden: true, reason: reason!.trim(), at: scenarioNow().toISOString() }
        : { hidden: false };
      writeReviewModeration(moderation);
      invalidateReviewCache();
      logActivity("reviews", hidden ? "review.hidden" : "review.restored", reviewId, review.customerName,
        hidden ? { reason: reason!.trim() } : undefined);
      return allAdminReviews();
    }, "reviews", "edit");
  },

  getNotifications() {
    return ready(() => listAllNotifications(), "notifications", "view");
  },

  sendAnnouncement(input: AnnouncementInput) {
    return ready(() => {
      const title = input.title.trim();
      const body = input.body.trim();
      if (!title || !body) invalid("admin:invalid_announcement");
      let recipients: string[];
      if (input.userId) {
        const account = listMockAccounts().find((item) => item.id === input.userId && item.active !== false);
        if (!account) invalid("admin:not_found");
        recipients = [account.id];
      } else {
        recipients = listMockAccounts()
          .filter((item) => item.role === "customer" && item.active !== false)
          .map((item) => item.id);
      }
      publishAnnouncement({ title, body, recipientUserIds: recipients, createdAt: scenarioNow().toISOString() });
      logActivity("notifications", "announcement.sent", "announcement", title, {
        recipients: String(recipients.length),
      });
      return listAllNotifications();
    }, "notifications", "edit");
  },

  getHomeBanner(): MaybePromise<HomeBanner> {
    return ready(() => readHomeBanner(), "home-banner", "view");
  },

  saveHomeBanner(input: HomeBanner): MaybePromise<HomeBanner> {
    return ready(() => {
      if (!Number.isInteger(input.discountPercent) || input.discountPercent < 0 || input.discountPercent > 100
        || !input.subtitle.trim() || !input.imageUrl.trim()) invalid("admin:invalid_banner");
      const banner = writeHomeBanner({
        discountPercent: input.discountPercent,
        subtitle: input.subtitle.trim(),
        imageUrl: input.imageUrl.trim(),
        active: input.active,
      });
      invalidateHomeCache();
      logActivity("home-banner", "homeBanner.updated", "home-banner", banner.subtitle);
      return banner;
    }, "home-banner", "edit");
  },

  getAdmins(): MaybePromise<AdminAccount[]> {
    return ready(
      () => listMockAccounts().filter((account) => account.role === "admin").map(adminAccountPayload),
      "admins",
      "view",
    );
  },

  saveAdmin(input: AdminAccountInput): MaybePromise<AdminAccount[]> {
    return ready(() => {
      const name = input.name.trim();
      const phone = input.phone.trim();
      if (!name || !isValidPhone(phone)) invalid("admin:invalid_admin");
      const accounts = listMockAccounts();
      if (accounts.some((item) => item.id !== input.id && normalizePhone(item.phone) === normalizePhone(phone))) {
        invalid("admin:phone_exists");
      }
      const existing = input.id
        ? accounts.find((item) => item.id === input.id && item.role === "admin")
        : undefined;
      if (input.id && !existing) invalid("admin:not_found");
      if (!existing && (!input.password || input.password.length < 4)) invalid("admin:invalid_admin");
      const session = currentSession();
      if (existing && existing.id === session.userId && !input.active) invalid("admin:self_protected");
      const permissions = Object.fromEntries(
        adminSections.map((section) => [section, (input.permissions[section] ?? "none") as AdminAccess]),
      ) as Record<string, AdminAccess>;
      const next: MockAccount = {
        ...(existing ?? {
          id: `admin-${Date.now()}`,
          role: "admin" as const,
          cityId: "tehran",
          createdAt: scenarioNow().toISOString(),
        }),
        name,
        phone,
        role: "admin",
        active: input.active,
        adminRole: input.adminRole,
        adminPermissions: permissions,
        ...(input.password ? { password: input.password } : {}),
      };
      const resulting = existing
        ? accounts.map((item) => item.id === next.id ? { ...item, ...next } : item)
        : [...accounts, next];
      if (!resulting.some(isActiveSuperAdmin)) invalid("admin:last_super_admin");
      saveMockAccount(next);
      logActivity("admins", existing ? "admin.updated" : "admin.created", next.id, name);
      return listMockAccounts().filter((item) => item.role === "admin").map(adminAccountPayload);
    }, "admins", "edit");
  },

  getFoundingStats(): MaybePromise<FoundingOverview> {
    return ready(() => {
      const settings = foundingSettingsFor(readPolicy());
      const records = ensureFoundingBackfill();
      const used = new Map<string, number>();
      for (const record of records) used.set(record.category, (used.get(record.category) ?? 0) + 1);
      const categories = [...new Set([
        ...used.keys(),
        ...listBusinessDetails().map((business) => business.category),
      ])].sort((a, b) => a.localeCompare(b, "fa")).map((category) => ({
        category,
        used: used.get(category) ?? 0,
        remaining: Math.max(0, settings.limitPerCategory - (used.get(category) ?? 0)),
      }));
      return { enabled: settings.enabled, limit: settings.limitPerCategory, categories };
    }, "settings", "view");
  },

  getPolicy(): MaybePromise<PlatformPolicy> {
    return ready(() => readPolicy(), "settings", "view");
  },

  updatePolicy(patch: Partial<PlatformPolicy>): MaybePromise<PlatformPolicy> {
    return ready(() => {
      const policy = validatePolicy({ ...readPolicy(), ...patch });
      writePolicy(policy);
      invalidateBusinessCache();
      invalidateHomeCache();
      logActivity("settings", "settings.updated", "policy", "تنظیمات پلتفرم");
      return policy;
    }, "settings", "edit");
  },
};
