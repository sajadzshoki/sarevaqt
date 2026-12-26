import { findBusinessDetail, listBusinessDetails } from "@/mocks/businessDirectory";
import { readBookings, writeBookings } from "@/mocks/bookingStore";
import { listMockAccounts, saveMockAccount } from "@/mocks/authAccounts";
import { readAdminCategories, readAdminLocations, readAdminUsers, writeAdminCategories, writeAdminLocations } from "@/mocks/adminStore";
import { writeBusinessDetail } from "@/mocks/businessStore";
import { appendLedgerEntries, ensureLedgerForBookings } from "@/mocks/ledgerStore";
import { readSettlements, readSettlementReversals, writeSettlements, writeSettlementReversals } from "@/mocks/settlementStore";
import { adminSettlementOverview } from "../settlement/shared";
import { eligibleSettlementRows, settlementRowsTotal } from "@/lib/settlement";
import { readPolicy, writePolicy } from "@/mocks/policyStore";
import { readScenario, scenarioNow } from "@/mocks/scenario";
import { commissionRateForBusiness } from "@/lib/booking";
import { refundLedgerEntries, summarizeLedger as summarizeLedgerEntries } from "@/lib/ledger";
import { applyBookingTransition, findAvailableBookingSlot } from "@/lib/bookingOperations";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import { invalidateBusinessCache } from "@/lib/businessCache";
import { invalidateHomeCache } from "@/lib/homeCache";
import type {
  AdminUser,
  Booking,
  BusinessDetail,
  CancellationPolicy,
  Category,
  CategoryIcon,
  FinancePeriod,
  PlatformPolicy,
  Role,
  SettlementRecord,
  SettlementReversalRecord,
} from "@/types/models";
import type {
  AdminBookingUpdate,
  AdminBusinessUpdate,
  AdminCategoryInput,
  AdminFinanceOverview,
  AdminLocationData,
  AdminLocationInput,
  AdminService,
  AdminUserUpdate,
  MaybePromise,
  RecordSettlementInput,
  ReverseSettlementInput,
} from "../types";
import { mockBusinessManagementService, validBusinessPatch } from "../management/mock";
import { adminReady, currentSession, requireAdmin } from "./shared";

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
  if (!Number.isInteger(policy.depositMinFixed) || !Number.isInteger(policy.depositMaxFixed)
    || policy.depositMinFixed < 0 || policy.depositMaxFixed < 0
    || policy.depositMinFixed > policy.depositMaxFixed) invalid("admin:invalid_policy");
  return policy;
}

function settlementOverview() {
  const businesses = listBusinessDetails();
  const bookings = readBookings();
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
  const bookings = readBookings();
  const entries = ensureLedgerForBookings(bookings);
  const eligible = eligibleSettlementRows(entries, bookings, readSettlements())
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

export const mockAdminService: AdminService = {
  getBusinesses(): MaybePromise<BusinessDetail[]> {
    return ready(() => readScenario() === "empty" ? [] : listBusinessDetails());
  },

  updateBusiness(businessId: string, input: AdminBusinessUpdate): MaybePromise<BusinessDetail> {
    return ready(() => {
      const current = findBusinessDetail(businessId);
      if (!current) invalid("admin:not_found");
      const patched = validBusinessPatch(current, input);
      const status = input.status ?? current.status ?? "active";
      if (status !== "active" && status !== "inactive") invalid();
      const override = input.commissionRateOverride === undefined
        ? current.commissionRateOverride
        : input.commissionRateOverride ?? undefined;
      if (override != null && !validRate(override)) invalid("admin:invalid_commission");
      if ((current.mode ?? "booking") === "showcase" && override != null) invalid("admin:invalid_commission");
      const cancellationPolicy = input.cancellationPolicy === undefined
        ? current.cancellationPolicy
        : input.cancellationPolicy ?? undefined;
      if (cancellationPolicy) validateCancellationPolicy(cancellationPolicy);
      const updated: BusinessDetail = {
        ...patched,
        status,
        commissionRateOverride: override,
        cancellationPolicy,
        commissionRate: commissionRateForBusiness({ ...patched, commissionRateOverride: override }, readPolicy()),
      };
      writeBusinessDetail(updated);
      invalidateBusinessCache();
      invalidateHomeCache();
      return updated;
    });
  },

  getUsers(): MaybePromise<AdminUser[]> {
    return ready(() => readScenario() === "empty" ? [] : readAdminUsers());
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
      return userPayload(updated);
    });
  },

  getLocations(): MaybePromise<AdminLocationData> {
    return ready(() => readScenario() === "empty"
      ? { provinces: [], cities: [], neighborhoods: [] }
      : readAdminLocations());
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
    });
  },

  getCategories(): MaybePromise<Category[]> {
    return ready(() => readScenario() === "empty" ? [] : readAdminCategories());
  },

  saveCategory(input: AdminCategoryInput): MaybePromise<Category[]> {
    return ready(() => {
      const name = input.name.trim();
      if (!name || !icons.includes(input.icon)) invalid();
      const current = readAdminCategories();
      const existing = input.id ? current.find((item) => item.id === input.id) : undefined;
      if (input.id && !existing) invalid("admin:not_found");
      const category: Category = {
        id: existing?.id ?? `category-${Date.now()}`,
        name,
        icon: input.icon,
        active: input.active ?? existing?.active ?? true,
      };
      const categories = input.id
        ? current.map((item) => item.id === category.id ? category : item)
        : [...current, category];
      writeAdminCategories(categories);
      invalidateHomeCache();
      return categories;
    });
  },

  getBookings(): MaybePromise<Booking[]> {
    return ready(() => readScenario() === "empty"
      ? []
      : [...readBookings()].sort((a, b) => b.startsAt.localeCompare(a.startsAt)));
  },

  updateBooking(businessId: string, bookingId: string, input: AdminBookingUpdate): MaybePromise<Booking> {
    requireAdmin();
    return ready(() => {
      const stored = readBookings();
      const booking = stored.find((item) => item.id === bookingId && item.businessId === businessId);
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
          bookings: stored.filter((item) => item.id !== booking.id),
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
      writeBookings(stored.map((item) => item.id === booking.id ? updated : item));
      if (status !== booking.status && (status === "cancelled" || status === "no_show")) {
        appendLedgerEntries(refundLedgerEntries(updated, updated.refundedAmount ?? 0, scenarioNow().toISOString()));
      }
      invalidateBusinessCache();
      invalidateHomeCache();
      return updated;
    });
  },

  updateBookingStatus(businessId: string, bookingId: string, status: Booking["status"]): MaybePromise<Booking> {
    requireAdmin();
    return mockBusinessManagementService.updateBookingStatus(businessId, bookingId, status);
  },

  getFinance(period: FinancePeriod = "month"): MaybePromise<AdminFinanceOverview> {
    return ready(() => {
      const serverTime = scenarioNow().toISOString();
      if (readScenario() === "empty") {
        return { total: summarizeLedgerEntries([], serverTime, period), rows: [] };
      }
      const businesses = listBusinessDetails();
      const bookings = readBookings();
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
    });
  },

  getSettlements() {
    return ready(() => settlementOverview());
  },

  async recordSettlement(input: RecordSettlementInput) {
    return ready(() => createSettlement(input));
  },

  async reverseSettlement(input: ReverseSettlementInput) {
    return ready(() => reverseSettlement(input));
  },

  getPolicy(): MaybePromise<PlatformPolicy> {
    return ready(() => readPolicy());
  },

  updatePolicy(patch: Partial<PlatformPolicy>): MaybePromise<PlatformPolicy> {
    return ready(() => {
      const policy = validatePolicy({ ...readPolicy(), ...patch });
      writePolicy(policy);
      invalidateBusinessCache();
      invalidateHomeCache();
      return policy;
    });
  },
};
