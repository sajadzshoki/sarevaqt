import { readPolicy } from "@/mocks/policyStore";
import { findBusinessDetail } from "@/mocks/businessDirectory";
import { readBookings, readPayments, writeBookings, writePayments } from "@/mocks/bookingStore";
import { readBusinessCustomers, writeBusinessCustomers } from "@/mocks/reviewStore";
import { appendLedgerEntries, ensureLedgerForBookings } from "@/mocks/ledgerStore";
import { refundLedgerEntries, summarizeLedger } from "@/lib/ledger";
import { applyBookingTransition, createBookingRecord } from "@/lib/bookingOperations";
import { listMockAccounts } from "@/mocks/authAccounts";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import { writeBusinessDetail } from "@/mocks/businessStore";
import { readBusinessMode } from "@/mocks/modeStore";
import { readJson } from "@/mocks/store";
import { readScenario, scenarioDelay, scenarioNow } from "@/mocks/scenario";
import {
  businessAccess,
  businessBookings,
  canActOnBooking,
  canCreateSchedule,
  canEditScheduleRule,
  scopeBusinessPayload,
} from "@/lib/businessAccess";
import {
  cancellationPolicyForBusiness,
  capableStaffForServices,
  commissionRateForBusiness,
  isBookableService,
  staffCanProvideServices,
  tehranDayKey,
  validateDepositConfiguration,
} from "@/lib/booking";
import { invalidateBusinessCache } from "@/lib/businessCache";
import { invalidateHomeCache } from "@/lib/homeCache";
import type { Booking, BusinessCustomer, BusinessDetail, FinancePeriod, Payment, Service, Staff } from "@/types/models";
import type {
  AddBusinessCustomerInput,
  BusinessManagementService,
  BusinessUpdateInput,
  CreateManualBookingInput,
  ScheduleRuleInput,
  ServiceInput,
  StaffInput,
} from "../types";
import { guestSession } from "../session/defaults";
import { assertBookingServiceLimit } from "../packages/mockShared";

function currentSession() {
  return readJson("session", guestSession());
}

async function ready(): Promise<void> {
  if (readScenario() === "error") throw new Error("scenario: error");
  await scenarioDelay();
}

function readableBusiness(businessId: string): BusinessDetail {
  const detail = findBusinessDetail(businessId);
  if (!detail) throw new Error("business:not_found");
  const session = currentSession();
  if (!businessAccess(detail, session).allowed) throw new Error("business:forbidden");
  return {
    ...detail,
    mode: readBusinessMode(detail.id, detail.mode ?? "booking"),
    commissionRate: commissionRateForBusiness(detail, readPolicy()),
    serverTime: scenarioNow().toISOString(),
  };
}

function ownedBusiness(businessId: string): BusinessDetail {
  const detail = readableBusiness(businessId);
  if (!businessAccess(detail, currentSession()).owner) throw new Error("business:forbidden");
  return detail;
}

function visibleBusiness(detail: BusinessDetail): BusinessDetail {
  return scopeBusinessPayload(detail, currentSession(), readBookings());
}

function saved(detail: BusinessDetail): BusinessDetail {
  writeBusinessDetail(detail);
  invalidateBusinessCache();
  invalidateHomeCache();
  // Writes also return a scoped payload; staff must not receive other staff records.
  return visibleBusiness(detail);
}

function emptyDetail(detail: BusinessDetail): BusinessDetail {
  return { ...detail, services: [], staff: [], scheduleRules: [], bookings: [], serviceCount: 0 };
}

function validBusinessPatch(current: BusinessDetail, input: BusinessUpdateInput): BusinessDetail {
  const name = input.name?.trim() ?? current.name;
  const category = input.category?.trim() ?? current.category;
  const address = input.address?.trim() ?? current.address;
  if (!name || !category || !address) throw new Error("business:invalid");
  const horizon = input.bookingHorizonDays ?? current.bookingHorizonDays ?? 30;
  if (!Number.isInteger(horizon) || horizon < 1 || horizon > 365) throw new Error("business:invalid_horizon");
  if (input.commissionRate !== undefined && currentSession().role !== "admin") {
    throw new Error("business:forbidden");
  }
  if ((current.mode ?? "booking") === "showcase" && input.commissionRate !== undefined) {
    throw new Error("business:invalid_commission");
  }
  if ((current.mode ?? "booking") === "showcase" && input.bookingHorizonDays !== undefined) {
    throw new Error("business:invalid_horizon");
  }
  const phone = input.phone ?? current.phone;
  if ((current.mode ?? "booking") === "showcase" && !phone?.trim()) {
    throw new Error("business:invalid_phone");
  }
  const commissionRate = input.commissionRate ?? commissionRateForBusiness(current, readPolicy());
  if (!Number.isFinite(commissionRate) || commissionRate < 0 || commissionRate > 100) {
    throw new Error("business:invalid_commission");
  }
  return {
    ...current,
    name,
    category,
    address,
    addressText: address,
    phone,
    bookingHorizonDays: horizon,
    commissionRate,
    commissionRateOverride: input.commissionRate ?? current.commissionRateOverride,
  };
}

function serviceFromInput(current: BusinessDetail, input: ServiceInput): Service {
  const existing = input.id ? current.services.find((service) => service.id === input.id) : undefined;
  if (input.id && !existing) throw new Error("business:service_not_found");
  const name = input.name.trim();
  const bookingMode = (current.mode ?? "booking") === "booking";
  const durationMinutes = input.durationMinutes === undefined
    ? existing?.durationMinutes
    : input.durationMinutes ?? undefined;
  const price = input.price === undefined ? existing?.price : input.price ?? undefined;
  const invalidOptionalDuration = durationMinutes != null
    && (!Number.isInteger(durationMinutes) || durationMinutes <= 0);
  const invalidPrice = price != null && (!Number.isInteger(price) || price < 0);
  if (!name || invalidOptionalDuration || invalidPrice
    || (bookingMode && (durationMinutes == null || price == null))) {
    throw new Error("business:invalid_service");
  }
  const paymentMode = bookingMode ? input.paymentMode ?? existing?.paymentMode ?? "none" : "none";
  const service: Service = {
    ...existing,
    id: existing?.id ?? `svc-${Date.now()}`,
    businessId: current.id,
    name,
    durationMinutes,
    price,
    paymentMode,
    depositKind: paymentMode === "deposit" ? input.depositKind : undefined,
    depositValue: paymentMode === "deposit" ? input.depositValue : undefined,
    active: input.active ?? existing?.active ?? true,
  };
  if (bookingMode && !validateDepositConfiguration(service, readPolicy())) {
    throw new Error("business:invalid_deposit");
  }
  return service;
}

function scheduleFromInput(current: BusinessDetail, input: ScheduleRuleInput) {
  const existing = input.id ? (current.scheduleRules ?? []).find((rule) => rule.id === input.id) : undefined;
  if (input.id && !existing) throw new Error("business:schedule_not_found");
  if (!Number.isInteger(input.weekday) || input.weekday < 0 || input.weekday > 6
    || !Number.isInteger(input.startMinute) || !Number.isInteger(input.endMinute)
    || input.startMinute < 0 || input.endMinute > 1440 || input.startMinute >= input.endMinute) {
    throw new Error("business:invalid_schedule");
  }
  if (input.staffId && !current.staff?.some((staff) => staff.id === input.staffId && staff.active)) {
    throw new Error("business:invalid_staff");
  }
  return {
    ...existing,
    id: existing?.id ?? `schedule-${Date.now()}`,
    businessId: current.id,
    weekday: input.weekday,
    startMinute: input.startMinute,
    endMinute: input.endMinute,
    active: input.active ?? existing?.active ?? true,
    staffId: input.staffId,
  };
}

function staffFromInput(current: BusinessDetail, input: StaffInput): Staff {
  const existing = input.id ? current.staff?.find((staff) => staff.id === input.id) : undefined;
  if (input.id && !existing) throw new Error("business:staff_not_found");
  const name = input.name.trim();
  const serviceIds = [...new Set(input.serviceIds)];
  if (!name || serviceIds.some((id) => !current.services.some((service) => service.id === id))) {
    throw new Error("business:invalid_staff");
  }
  return {
    ...existing,
    id: existing?.id ?? `staff-${Date.now()}`,
    businessId: current.id,
    userId: input.userId ?? existing?.userId,
    name,
    active: input.active ?? existing?.active ?? true,
    serviceIds,
    permissions: ["own_bookings"],
  };
}

function bookingSelection(businessId: string, serviceIds: readonly string[]) {
  if (serviceIds.length === 0 || new Set(serviceIds).size !== serviceIds.length) return null;
  const detail = findBusinessDetail(businessId);
  if (!detail) return null;
  const business = { ...detail, mode: readBusinessMode(detail.id, detail.mode ?? "booking") };
  const services: Service[] = [];
  for (const serviceId of serviceIds) {
    const service = business.services.find((item) => item.id === serviceId && item.active !== false);
    if (!service) return null;
    services.push(service);
  }
  return { business, services };
}

function bookingPolicy(detail: BusinessDetail) {
  return cancellationPolicyForBusiness(detail, readPolicy());
}

function visibleBookings(detail: BusinessDetail): Booking[] {
  return (visibleBusiness(detail).bookings ?? []) as Booking[];
}

function accountForPhone(phone: string) {
  const normalized = normalizePhone(phone);
  return listMockAccounts().find((account) => normalizePhone(account.phone) === normalized);
}

function accountForBooking(booking: Booking) {
  return listMockAccounts().find((account) => account.id === booking.customerId)
    ?? (booking.customerPhone ? accountForPhone(booking.customerPhone) : undefined);
}

function upsertCustomer(input: {
  businessId: string;
  phone: string;
  name?: string;
  customerId?: string;
  avatarUrl?: string;
}): BusinessCustomer {
  const phone = normalizePhone(input.phone);
  const customers = readBusinessCustomers();
  const existing = customers.find((customer) =>
    customer.businessId === input.businessId && normalizePhone(customer.phone) === phone);
  const account = accountForPhone(phone);
  const customer: BusinessCustomer = {
    id: existing?.id ?? `business-customer-${Date.now()}`,
    businessId: input.businessId,
    customerId: input.customerId ?? existing?.customerId ?? account?.id,
    phone,
    name: input.name?.trim() || existing?.name || account?.name || undefined,
    avatarUrl: input.avatarUrl ?? existing?.avatarUrl ?? account?.avatarUrl ?? undefined,
    createdAt: existing?.createdAt ?? scenarioNow().toISOString(),
  };
  writeBusinessCustomers(existing
    ? customers.map((item) => item.id === existing.id ? customer : item)
    : [...customers, customer]);
  return customer;
}

function assertBookingMode(detail: BusinessDetail): void {
  if ((detail.mode ?? "booking") === "showcase") throw new Error("business:showcase_hidden");
}

export const mockBusinessManagementService: BusinessManagementService = {
  async getBusiness(businessId: string): Promise<BusinessDetail> {
    await ready();
    const detail = readableBusiness(businessId);
    const visible = visibleBusiness(detail);
    return readScenario() === "empty" ? emptyDetail(visible) : visible;
  },

  async updateBusiness(businessId: string, input: BusinessUpdateInput): Promise<BusinessDetail> {
    await ready();
    return saved(validBusinessPatch(ownedBusiness(businessId), input));
  },

  async saveService(businessId: string, input: ServiceInput): Promise<BusinessDetail> {
    await ready();
    const current = ownedBusiness(businessId);
    const service = serviceFromInput(current, input);
    const services = input.id
      ? current.services.map((item) => item.id === service.id ? service : item)
      : [...current.services, service];
    return saved({ ...current, services, serviceCount: services.length });
  },

  async saveSchedule(businessId: string, input: ScheduleRuleInput): Promise<BusinessDetail> {
    await ready();
    const current = readableBusiness(businessId);
    if ((current.mode ?? "booking") === "showcase") throw new Error("business:showcase_schedule_hidden");
    const session = currentSession();
    const access = businessAccess(current, session);
    if (!access.owner) {
      const existing = input.id
        ? (current.scheduleRules ?? []).find((rule) => rule.id === input.id)
        : undefined;
      if (input.id && (!existing || !canEditScheduleRule(current, session, existing))) {
        throw new Error("business:forbidden");
      }
      if (!input.id && !canCreateSchedule(current, session, input.staffId)) {
        throw new Error("business:forbidden");
      }
    }
    const rule = scheduleFromInput(current, input);
    if (!access.owner && !canEditScheduleRule(current, session, rule)) {
      throw new Error("business:forbidden");
    }
    const rules = input.id
      ? (current.scheduleRules ?? []).map((item) => item.id === rule.id ? rule : item)
      : [...(current.scheduleRules ?? []), rule];
    return saved({ ...current, scheduleRules: rules });
  },

  async saveStaff(businessId: string, input: StaffInput): Promise<BusinessDetail> {
    await ready();
    const current = ownedBusiness(businessId);
    const staff = staffFromInput(current, input);
    const staffMembers = input.id
      ? (current.staff ?? []).map((item) => item.id === staff.id ? staff : item)
      : [...(current.staff ?? []), staff];
    return saved({ ...current, staff: staffMembers });
  },

  async getAppointments(businessId: string, date?: string): Promise<Booking[]> {
    await ready();
    const detail = readableBusiness(businessId);
    assertBookingMode(detail);
    if (readScenario() === "empty") return [];
    const requestedDay = date ? tehranDayKey(date) : null;
    return visibleBookings(detail)
      .filter((booking) => !requestedDay || tehranDayKey(booking.startsAt) === requestedDay)
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  },

  async updateBookingStatus(businessId: string, bookingId: string, status: Booking["status"]): Promise<Booking> {
    await ready();
    const detail = readableBusiness(businessId);
    assertBookingMode(detail);
    const session = currentSession();
    const stored = readBookings();
    const booking = (stored.find((item) => item.id === bookingId)
      ?? (businessBookings(detail, stored) as Booking[]).find((item) => item.id === bookingId));
    if (!booking || booking.businessId !== detail.id) throw new Error("booking:not_found");
    const actor = session.role === "staff" ? "staff" : "business";
    if (!canActOnBooking(detail, session, booking, actor)) throw new Error("booking:forbidden");
    const serverTime = scenarioNow();
    const updated = applyBookingTransition(booking, status, actor, serverTime);
    writeBookings(stored.some((item) => item.id === booking.id)
      ? stored.map((item) => item.id === booking.id ? updated : item)
      : [...stored, updated]);
    if (status === "cancelled" || status === "no_show") {
      appendLedgerEntries(refundLedgerEntries(updated, updated.refundedAmount ?? 0, serverTime.toISOString()));
    }
    invalidateBusinessCache();
    return updated;
  },

  async createManualBooking(businessId: string, input: CreateManualBookingInput): Promise<Booking> {
    await ready();
    const detail = readableBusiness(businessId);
    assertBookingMode(detail);
    const session = currentSession();
    const access = businessAccess(detail, session);
    if (!access.owner && (!input.staffId || !access.staff.some((staff) => staff.id === input.staffId))) {
      throw new Error("business:forbidden");
    }
    const selection = bookingSelection(businessId, input.serviceIds);
    if (!selection || (selection.business.mode ?? "booking") === "showcase") {
      throw new Error("booking:not_available");
    }
    const { business, services } = selection;
    assertBookingServiceLimit(businessId, services.length);
    if (services.some((service) => !isBookableService(service))) throw new Error("booking:not_available");
    if (services.some((service) => !validateDepositConfiguration(service, readPolicy()))) {
      throw new Error("booking:invalid_deposit");
    }
    if (input.staffId) {
      const staff = business.staff?.find((item) => item.id === input.staffId && item.active);
      if (!staff || !staffCanProvideServices(staff, services)) throw new Error("booking:invalid_staff");
    } else if ((business.staff?.length ?? 0) > 0 && capableStaffForServices(business, services).length === 0) {
      throw new Error("booking:invalid_staff");
    }
    const phone = input.customerPhone?.trim() ? normalizePhone(input.customerPhone) : "";
    if (phone && !isValidPhone(phone)) throw new Error("business:invalid_phone");
    const account = phone ? accountForPhone(phone) : undefined;
    const existing = phone ? readBusinessCustomers().find((customer) =>
      customer.businessId === businessId && normalizePhone(customer.phone) === phone) : undefined;
    const customerName = input.customerName.trim() || existing?.name || account?.name || phone;
    if (!customerName) throw new Error("business:invalid_customer");
    const customerId = existing?.customerId ?? account?.id ?? existing?.id
      ?? (phone ? `manual-customer-${phone}` : `walk-in-${Date.now()}`);
    const stored = readBookings();
    const serverTime = scenarioNow();
    const booking = createBookingRecord({
      id: `booking-${Date.now()}`,
      business,
      services,
      startsAt: input.startsAt,
      staffId: input.staffId,
      customerId,
      customerName,
      customerPhone: phone || undefined,
      customerAvatarUrl: existing?.avatarUrl ?? account?.avatarUrl ?? undefined,
      source: "manual",
      serverTime,
      bookings: [...(business.bookings ?? []), ...stored],
      cancellationPolicy: bookingPolicy(business),
      commissionRate: commissionRateForBusiness(business, readPolicy()),
    });
    writeBookings([...stored, booking]);
    invalidateBusinessCache();
    if (booking.depositAmount > 0) {
      const payment: Payment = {
        id: `payment-${booking.id}`,
        bookingId: booking.id,
        amount: booking.depositAmount,
        kind: "deposit",
        status: "pending",
      };
      writePayments([...readPayments(), payment]);
    }
    if (phone) {
      upsertCustomer({
        businessId,
        phone,
        name: customerName,
        customerId,
        avatarUrl: booking.customerAvatarUrl,
      });
    }
    return booking;
  },

  async listCustomers(businessId: string): Promise<BusinessCustomer[]> {
    await ready();
    const detail = ownedBusiness(businessId);
    if (readScenario() === "empty") return [];
    const customers = readBusinessCustomers().filter((customer) => customer.businessId === businessId);
    const today = tehranDayKey(scenarioNow());
    for (const booking of visibleBookings(detail).filter((item) => tehranDayKey(item.startsAt) === today)) {
      const account = accountForBooking(booking);
      const phone = booking.customerPhone ?? account?.phone ?? "";
      const exists = customers.some((customer) =>
        (booking.customerId && customer.customerId === booking.customerId)
        || (phone && normalizePhone(customer.phone) === normalizePhone(phone)));
      if (exists) continue;
      customers.push({
        id: `booking-customer-${booking.customerId ?? booking.id}`,
        businessId,
        customerId: booking.customerId,
        phone,
        name: booking.customerName ?? account?.name ?? booking.customerId ?? booking.id,
        avatarUrl: booking.customerAvatarUrl ?? account?.avatarUrl ?? undefined,
        createdAt: booking.createdAt,
      });
    }
    return customers.sort((a, b) => (a.name ?? a.phone).localeCompare(b.name ?? b.phone, "fa"));
  },

  async addCustomer(businessId: string, input: AddBusinessCustomerInput): Promise<BusinessCustomer> {
    await ready();
    ownedBusiness(businessId);
    const phone = normalizePhone(input.phone);
    if (!isValidPhone(phone)) throw new Error("business:invalid_phone");
    return upsertCustomer({ businessId, phone, name: input.name });
  },

  async getFinance(businessId: string, period: FinancePeriod = "month") {
    await ready();
    const detail = ownedBusiness(businessId);
    assertBookingMode(detail);
    const serverTime = scenarioNow().toISOString();
    if (readScenario() === "empty") return summarizeLedger([], serverTime, period);
    const bookings = readBookings().filter((booking) => booking.businessId === businessId);
    const entries = ensureLedgerForBookings(bookings).filter((entry) => entry.businessId === businessId);
    return summarizeLedger(entries, serverTime, period);
  },
};
