import { findBusinessDetail, listBusinessDetails } from "@/mocks/businessDirectory";
import { readBookings } from "@/mocks/bookingStore";
import { listMockAccounts, saveMockAccount } from "@/mocks/authAccounts";
import { readAdminCategories, readAdminLocations, readAdminUsers, writeAdminCategories, writeAdminLocations } from "@/mocks/adminStore";
import { writeBusinessDetail } from "@/mocks/businessStore";
import { ensureLedgerForBookings } from "@/mocks/ledgerStore";
import { readPolicy, writePolicy } from "@/mocks/policyStore";
import { readScenario, scenarioDelay, scenarioNow } from "@/mocks/scenario";
import { readJson } from "@/mocks/store";
import { commissionRateForBusiness } from "@/lib/booking";
import { summarizeLedger as summarizeLedgerEntries } from "@/lib/ledger";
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
} from "@/types/models";
import type {
  AdminBusinessUpdate,
  AdminCategoryInput,
  AdminFinanceOverview,
  AdminLocationData,
  AdminLocationInput,
  AdminService,
  AdminUserUpdate,
  MaybePromise,
} from "../types";
import { guestSession } from "../session/defaults";
import { mockBusinessManagementService } from "../management/mock";

const icons: CategoryIcon[] = ["grid", "barbell", "scissors", "heart", "car"];
const roles: Role[] = ["customer", "business", "staff", "admin"];

function currentSession() {
  return readJson("session", guestSession());
}

function requireAdmin(): void {
  const session = currentSession();
  if (session.role !== "admin" || !session.userId || session.adminAuthenticated !== true) {
    throw new Error("admin:forbidden");
  }
}

function ready<T>(load: () => T): MaybePromise<T> {
  requireAdmin();
  if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
  if (readScenario() === "slow") return scenarioDelay().then(load);
  return load();
}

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

function userPayload(account: ReturnType<typeof listMockAccounts>[number]): AdminUser {
  return {
    id: account.id,
    name: account.name,
    phone: account.phone,
    role: account.role,
    cityId: account.cityId,
    businessId: account.businessId ?? null,
    active: account.active !== false,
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
      const name = input.name?.trim() ?? current.name;
      const category = input.category?.trim() ?? current.category;
      if (!name || !category) invalid();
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
        ...current,
        name,
        category,
        status,
        commissionRateOverride: override,
        cancellationPolicy,
        commissionRate: commissionRateForBusiness({ ...current, commissionRateOverride: override }, readPolicy()),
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
      const role = input.role ?? account.role;
      if (!name || !roles.includes(role)) invalid();
      const session = currentSession();
      if (account.id === session.userId && (input.active === false || (input.role != null && input.role !== "admin"))) {
        invalid("admin:self_protected");
      }
      const updated = { ...account, name, role, cityId: input.cityId ?? account.cityId, active: input.active ?? account.active ?? true };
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
