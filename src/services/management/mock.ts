import { readPolicy } from "@/mocks/policyStore";
import { foundingSettingsFor } from "@/lib/founding";
import { foundingRecordFor } from "@/mocks/foundingStore";
import { findBusinessDetail, listBusinessDetails } from "@/mocks/businessDirectory";
import { readBookings, withBookingMutationLock, writeBookings } from "@/mocks/bookingStore";
import { readBusinessCustomers, writeBusinessCustomers } from "@/mocks/reviewStore";
import { appendLedgerEntries, ensureLedgerForBookings } from "@/mocks/ledgerStore";
import { manualBookingEntry, refundLedgerEntries, summarizeLedger } from "@/lib/ledger";
import { applyReferralBookingEffects } from "@/mocks/referralEffects";
import { settlementDataForBusiness } from "../settlement/shared";
import {
  isValidCardNumber,
  isValidIban,
  normalizeCardNumber,
  normalizeIban,
} from "@/lib/payoutAccount";
import {
  pendingSettlementRequest,
  readSettlementRequests,
  writeSettlementRequests,
} from "@/mocks/settlementStore";
import { applyBookingTransition, createBookingRecord, nextBookingId } from "@/lib/bookingOperations";
import { listMockAccounts, updateMockAccountProfile } from "@/mocks/authAccounts";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import { writeBusinessDetail, writeCustomBusiness } from "@/mocks/businessStore";
import { readBusinessMode, writeBusinessMode } from "@/mocks/modeStore";
import { readAdminLocations } from "@/mocks/adminStore";
import { SERVICE_DURATION_MAX, SERVICE_PRICE_MAX } from "@/lib/catalogLimits";
import {
  createCategoryChangeRequest,
  ownerCategoryChange,
  pendingCategoryChange,
  replacePendingCategoryChanges,
} from "@/mocks/categoryChangeStore";
import {
  publishCategoryChangeRequested,
  updateCategoryChangeNotifications,
} from "@/lib/notifications";
import { readJson, writeJson } from "@/mocks/store";
import { readScenario, scenarioDelay, scenarioNow } from "@/mocks/scenario";
import {
  businessAccess,
  businessBookings,
  canActOnBooking,
  canCreateSchedule,
  canEditScheduleRule,
  isActiveStaffMember,
  scopeBusinessPayload,
} from "@/lib/businessAccess";
import {
  cancellationPolicyForBusiness,
  capableStaffForServices,
  commissionRateForBusiness,
  isBookableService,
  scheduleBreaksAreValid,
  staffCanProvideServices,
  tehranDayKey,
  validateDepositConfiguration,
} from "@/lib/booking";
import { invalidateBusinessCache } from "@/lib/businessCache";
import { formatJalaliDayMonth, formatTime } from "@/lib/format";
import { t } from "@/i18n";
import { referralShareUrl } from "@/lib/referral";
import { referralCodeForOwner } from "@/mocks/referralStore";
import {
  INVITE_SMS_RATE_LIMIT_MS,
  appendSmsMessage,
  lastManualBookingInviteAt,
  manualBookingInviteSentTo,
} from "@/mocks/smsStore";
import { businessStatus, canBookBusiness } from "@/lib/businessStatus";
import { invalidateHomeCache } from "@/lib/homeCache";
import type { Booking, BusinessCustomer, BusinessDetail, FinancePeriod, ScheduleBreak, ScheduleRule, Service, Session, Staff, SettlementRequest, FoundingInfo } from "@/types/models";
import type {
  AddBusinessCustomerInput,
  BusinessManagementService,
  BusinessUpdateInput,
  CreateBusinessInput,
  CreateManualBookingInput,
  ScheduleBreakInput,
  ScheduleDraftInput,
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

function activeServiceCount(detail: Pick<BusinessDetail, "services">): number {
  return detail.services.filter((service) => service.active !== false).length;
}

function withOwnerCategoryChange(detail: BusinessDetail): BusinessDetail {
  const categoryChange = ownerCategoryChange(detail.id);
  return categoryChange ? { ...detail, categoryChange } : { ...detail, categoryChange: undefined };
}

function readableBusiness(businessId: string): BusinessDetail {
  const detail = findBusinessDetail(businessId);
  if (!detail) throw new Error("business:not_found");
  const session = currentSession();
  if (!businessAccess(detail, session).allowed) throw new Error("business:forbidden");
  if (businessStatus(detail.status) !== "approved" && session.role === "staff") {
    throw new Error("business:forbidden");
  }
  const access = businessAccess(detail, session);
  const payload: BusinessDetail = {
    ...detail,
    mode: readBusinessMode(detail.id, detail.mode ?? "booking"),
    commissionRate: commissionRateForBusiness(detail, readPolicy()),
    serverTime: scenarioNow().toISOString(),
    serviceCount: activeServiceCount(detail),
  };
  return access.owner ? withOwnerCategoryChange(payload) : payload;
}

function ownedBusiness(businessId: string): BusinessDetail {
  const detail = readableBusiness(businessId);
  if (!businessAccess(detail, currentSession()).owner) throw new Error("business:forbidden");
  return detail;
}

function visibleBusiness(detail: BusinessDetail): BusinessDetail {
  const scoped = scopeBusinessPayload(detail, currentSession(), readBookings());
  const accounts = listMockAccounts();
  return {
    ...scoped,
    ...(scoped.staff ? {
      staff: scoped.staff.map((member) => ({
        ...member,
        phone: member.phone ?? accounts.find((account) => account.id === member.userId)?.phone,
      })),
    } : {}),
  };
}

function saved(detail: BusinessDetail): BusinessDetail {
  const stored = { ...detail, serviceCount: activeServiceCount(detail) };
  delete stored.categoryChange;
  writeBusinessDetail(stored);
  invalidateBusinessCache();
  invalidateHomeCache();
  // Writes also return a scoped payload; staff must not receive other staff records.
  return visibleBusiness(withOwnerCategoryChange(stored));
}

function emptyDetail(detail: BusinessDetail): BusinessDetail {
  return { ...detail, services: [], staff: [], scheduleRules: [], bookings: [], serviceCount: 0 };
}

function locationPatch(
  current: Partial<BusinessDetail>,
  input: CreateBusinessInput | BusinessUpdateInput,
  required = false,
): Partial<BusinessDetail> {
  const hasLocationInput = required || [
    input.provinceId,
    input.cityId,
    input.neighborhoodId,
    input.mapPin,
    input.addressText,
    input.lat,
    input.lng,
  ].some((value) => value !== undefined);
  if (!hasLocationInput) return {};

  const provinceId = input.provinceId ?? current.provinceId;
  const cityId = input.cityId ?? current.cityId;
  const neighborhoodId = input.neighborhoodId ?? current.neighborhoodId;
  const locations = readAdminLocations();
  const province = locations.provinces.find((item) => item.id === provinceId && item.active !== false);
  const city = locations.cities.find((item) =>
    item.id === cityId && item.provinceId === provinceId && item.active !== false);
  const cityNeighborhoods = locations.neighborhoods.filter((item) =>
    item.cityId === cityId && item.active !== false);
  const neighborhood = cityNeighborhoods.find((item) => item.id === neighborhoodId);
  const addressText = input.address?.trim() || input.addressText?.trim()
    || current.addressText?.trim() || current.address?.trim() || "";
  const mapPin = input.mapPin?.trim() || current.mapPin?.trim() || addressText;
  const lat = input.lat === undefined ? current.lat : input.lat;
  const lng = input.lng === undefined ? current.lng : input.lng;
  const validCoordinates = lat != null && lng != null
    && Number.isFinite(lat) && Number.isFinite(lng)
    && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  const neighborhoodOk = cityNeighborhoods.length === 0
    ? !neighborhoodId
    : Boolean(neighborhood);
  if (!province || !city || !neighborhoodOk || !addressText || !mapPin || !validCoordinates) {
    throw new Error("business:invalid_location");
  }
  return { provinceId, cityId, neighborhoodId: neighborhood?.id, addressText, mapPin, lat, lng };
}

export function validBusinessPatch(
  current: BusinessDetail,
  input: BusinessUpdateInput,
  requireLocation = false,
): BusinessDetail {
  const name = input.name?.trim() ?? current.name;
  const category = input.category?.trim() ?? current.category;
  const logoUrl = input.logoUrl === undefined
    ? current.logoUrl
    : input.logoUrl?.trim() || null;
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
  const location = locationPatch(current, input, requireLocation);
  const documents = input.documents
    ? input.documents.map((document, index) => ({
        ...document,
        id: document.id ?? `document-${Date.now()}-${index}`,
        createdAt: scenarioNow().toISOString(),
      }))
    : current.documents;
  if (documents?.some((document) => !document.name.trim() || !document.dataUrl)) {
    throw new Error("business:invalid_document");
  }
  if ((requireLocation || input.resubmit === true) && readPolicy().businessDocumentRequired && !documents?.length) {
    throw new Error("business:document_required");
  }
  const breaks = input.breaks === undefined
    ? current.breaks
    : breaksFromInput(current, input.breaks, (current.scheduleRules ?? []).filter((rule) => !rule.staffId));
  return {
    ...current,
    ...location,
    name,
    category,
    logoUrl,
    address,
    addressText: location.addressText ?? address,
    phone,
    gallery: input.gallery
      ? {
          coverUrl: input.gallery.coverUrl || current.gallery.coverUrl,
          images: input.gallery.images ?? current.gallery.images ?? [],
          count: Math.max(input.gallery.images?.length ?? 0, current.gallery.count ?? 0),
        }
      : current.gallery,
    documents,
    about: input.about !== undefined ? input.about.trim() : current.about,
    bookingHorizonDays: horizon,
    breaks,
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
    && (!Number.isInteger(durationMinutes) || durationMinutes <= 0 || durationMinutes > SERVICE_DURATION_MAX);
  const invalidPrice = price != null && (!Number.isInteger(price) || price < 0 || price > SERVICE_PRICE_MAX);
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
    imageUrl: input.imageUrl ?? existing?.imageUrl,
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
  if (input.staffId && !current.staff?.some((staff) => staff.id === input.staffId && isActiveStaffMember(staff))) {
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

function breaksFromInput(
  current: BusinessDetail,
  input: readonly ScheduleBreakInput[],
  rules: readonly import("@/types/models").ScheduleRule[],
  existingBreaks: readonly ScheduleBreak[] = current.breaks ?? [],
): ScheduleBreak[] {
  const ids = new Set<string>();
  const breaks = input.map((item, index) => {
    const existing = item.id ? existingBreaks.find((breakItem) => breakItem.id === item.id) : undefined;
    if (item.id && !existing) throw new Error("business:invalid_break");
    if (!Number.isInteger(item.weekday) || item.weekday < 0 || item.weekday > 6
      || !Number.isInteger(item.startMinute) || !Number.isInteger(item.endMinute)
      || item.startMinute < 0 || item.endMinute > 1440 || item.startMinute >= item.endMinute) {
      throw new Error("business:invalid_break");
    }
    const id = existing?.id ?? `break-${Date.now()}-${index}`;
    if (ids.has(id)) throw new Error("business:invalid_break");
    ids.add(id);
    return {
      ...existing,
      id,
      weekday: item.weekday,
      startMinute: item.startMinute,
      endMinute: item.endMinute,
      active: item.active ?? existing?.active ?? true,
    };
  });
  if (!scheduleBreaksAreValid(breaks, rules)) throw new Error("business:invalid_break");
  return breaks;
}

function scheduleDraftRules(
  current: BusinessDetail,
  input: ScheduleDraftInput,
  staff?: Staff,
): ScheduleRule[] {
  const staffId = staff?.id;
  const existingRules = (current.scheduleRules ?? []).filter((rule) =>
    staffId ? rule.staffId === staffId : !rule.staffId);
  const staffRules = staff?.scheduleRules ?? [];
  return input.rules.map((rule, index) => {
    const existing = rule.id
      ? [...existingRules, ...staffRules].find((item) => item.id === rule.id)
      : undefined;
    if (rule.id && !existing) throw new Error("business:schedule_not_found");
    if (rule.staffId && rule.staffId !== staffId) throw new Error("business:invalid_schedule");
    if (!Number.isInteger(rule.weekday) || rule.weekday < 0 || rule.weekday > 6
      || !Number.isInteger(rule.startMinute) || !Number.isInteger(rule.endMinute)
      || rule.startMinute < 0 || rule.endMinute > 1440 || rule.startMinute >= rule.endMinute) {
      throw new Error("business:invalid_schedule");
    }
    return {
      ...existing,
      id: existing?.id ?? `schedule-${Date.now()}-${index}`,
      businessId: current.id,
      staffId,
      weekday: rule.weekday,
      startMinute: rule.startMinute,
      endMinute: rule.endMinute,
      active: rule.active ?? existing?.active ?? true,
    };
  });
}

function staffFromInput(current: BusinessDetail, input: StaffInput): Staff {
  const existing = input.id ? current.staff?.find((staff) => staff.id === input.id) : undefined;
  if (input.id && !existing) throw new Error("business:staff_not_found");
  const name = input.name.trim();
  const serviceIds = [...new Set(input.serviceIds)];
  if (!name || serviceIds.some((id) => !current.services.some((service) => service.id === id))) {
    throw new Error("business:invalid_staff");
  }
  const id = existing?.id ?? `staff-${Date.now()}`;
  let scheduleRules = input.scheduleRules === undefined
    ? existing?.scheduleRules
    : input.scheduleRules.map((rule, index) => {
        const existingRule = existing?.scheduleRules?.find((item) => item.id === rule.id);
        if (rule.id && !existingRule) throw new Error("business:invalid_schedule");
        if (!Number.isInteger(rule.weekday) || rule.weekday < 0 || rule.weekday > 6
          || !Number.isInteger(rule.startMinute) || !Number.isInteger(rule.endMinute)
          || rule.startMinute < 0 || rule.endMinute > 1440 || rule.startMinute >= rule.endMinute
          || (rule.staffId && rule.staffId !== id)) {
          throw new Error("business:invalid_schedule");
        }
        return {
          ...existingRule,
          id: existingRule?.id ?? `staff-schedule-${id}-${index}`,
          businessId: current.id,
          staffId: id,
          weekday: rule.weekday,
          startMinute: rule.startMinute,
          endMinute: rule.endMinute,
          active: rule.active ?? existingRule?.active ?? true,
        };
      });
  if (input.breaks !== undefined && scheduleRules === undefined) {
    const legacy = (current.scheduleRules ?? []).filter((rule) => rule.staffId === id);
    const base = legacy.length > 0
      ? legacy
      : (current.scheduleRules ?? []).filter((rule) => !rule.staffId);
    scheduleRules = base.map((rule, index) => ({
      ...rule,
      id: `staff-schedule-${id}-${index}`,
      staffId: id,
    }));
  }
  const breaks = input.breaks === undefined
    ? existing?.breaks
    : breaksFromInput(current, input.breaks, scheduleRules ?? [], existing?.breaks ?? []);
  if ((input.scheduleRules !== undefined || input.breaks !== undefined)
    && !scheduleBreaksAreValid(breaks ?? [], scheduleRules ?? [])) {
    throw new Error("business:invalid_break");
  }
  const pendingInvitation = existing?.status != null && existing.status !== "active";
  if (pendingInvitation && input.active === true) throw new Error("staff:invitation_required");
  return {
    ...existing,
    id,
    businessId: current.id,
    userId: pendingInvitation ? existing.userId : input.userId ?? existing?.userId,
    phone: existing?.phone,
    status: existing?.status ?? "active",
    invitationId: existing?.invitationId,
    name,
    active: pendingInvitation ? false : input.active ?? existing?.active ?? true,
    serviceIds,
    permissions: ["own_bookings"],
    scheduleRules,
    breaks,
  };
}

function bookingSelection(businessId: string, serviceIds: readonly string[]) {
  if (serviceIds.length === 0 || new Set(serviceIds).size !== serviceIds.length) return null;
  const detail = findBusinessDetail(businessId);
  if (!detail) return null;
  const business = { ...detail, mode: readBusinessMode(detail.id, detail.mode ?? "booking") };
  if (!canBookBusiness(business)) return null;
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

/**
 * MANUAL-5 (D141): invite SMS for walk-in phones with no app account.
 * Account holders are covered by the in-app booking notification instead.
 * Sent at most once per phone per business and rate-limited to one invite
 * per phone per 24h across businesses.
 */
function maybeSendManualBookingInvite(input: { business: BusinessDetail; phone: string; booking: Booking }): void {
  if (accountForPhone(input.phone)) return;
  if (manualBookingInviteSentTo(input.business.id, input.phone)) return;
  const now = scenarioNow();
  const last = lastManualBookingInviteAt(input.phone);
  if (last && now.getTime() - Date.parse(last) < INVITE_SMS_RATE_LIMIT_MS) return;
  const code = referralCodeForOwner("business", input.business.id);
  appendSmsMessage({
    id: `sms-${now.getTime()}-${input.booking.id}`,
    kind: "manual_booking_invite",
    phone: input.phone,
    businessId: input.business.id,
    body: t("manage.manual.inviteSms", {
      business: input.business.name,
      date: formatJalaliDayMonth(input.booking.startsAt),
      time: formatTime(input.booking.startsAt),
      link: code ? referralShareUrl(code) : "",
    }),
    createdAt: now.toISOString(),
  });
}

function assertBookingMode(detail: BusinessDetail): void {
  if ((detail.mode ?? "booking") === "showcase") throw new Error("business:showcase_hidden");
}

const mockBusinessManagementServiceImpl: BusinessManagementService = {
  async createBusiness(input: CreateBusinessInput): Promise<BusinessDetail> {
    await ready();
    const session = currentSession();
    if (!session.userId || (session.role !== "customer" && session.role !== "business")) {
      throw new Error("business:forbidden");
    }
    if (listBusinessDetails().some((business) => business.ownerId === session.userId)) {
      throw new Error("business:already_exists");
    }
    if (!input.phone.trim()) throw new Error("business:invalid_phone");
    const id = `business-${Date.now()}`;
    const mode = input.mode ?? "booking";
    const base: BusinessDetail = {
      id,
      ownerId: session.userId,
      name: "",
      category: "",
      address: "",
      addressText: "",
      phone: "",
      provinceId: input.provinceId,
      cityId: input.cityId,
      neighborhoodId: input.neighborhoodId,
      mapPin: input.mapPin,
      lat: input.lat,
      lng: input.lng,
      rating: 0,
      reviewCount: 0,
      distanceKm: 0,
      isVerified: false,
      isOpen: true,
      gallery: { coverUrl: "", count: 0, images: [] },
      about: "",
      serviceCount: 0,
      services: [],
      amenities: mode === "booking" ? ["online_booking"] : [],
      mode,
      status: "pending",
      bookingHorizonDays: 30,
      scheduleRules: [],
      staff: [],
      bookings: [],
      reviews: [],
    };
    const detail = validBusinessPatch(base, input, true);
    writeCustomBusiness(detail);
    writeBusinessMode(id, mode);
    const nextSession: Session = { ...session, role: "business", businessId: id, businessMode: mode };
    writeJson("session", nextSession);
    updateMockAccountProfile(nextSession);
    invalidateBusinessCache();
    invalidateHomeCache();
    return detail;
  },

  async getBusiness(businessId: string): Promise<BusinessDetail> {
    await ready();
    const detail = readableBusiness(businessId);
    const visible = visibleBusiness(detail);
    return readScenario() === "empty" ? emptyDetail(visible) : visible;
  },

  async updateBusiness(businessId: string, input: BusinessUpdateInput): Promise<BusinessDetail> {
    await ready();
    const current = ownedBusiness(businessId);
    const patched = validBusinessPatch(current, input);
    const session = currentSession();
    const resubmit = input.resubmit === true
      && session.role === "business"
      && current.status === "rejected";
    const reviewCategory = session.role === "business" && current.status === "approved";
    const categoryChanged = patched.category !== current.category;
    let next: BusinessDetail = {
      ...patched,
      status: resubmit ? "pending" : current.status,
      rejectionReason: resubmit ? undefined : current.rejectionReason,
    };
    if (reviewCategory) {
      next = { ...next, category: current.category };
      const pending = pendingCategoryChange(current.id);
      if (!categoryChanged) {
        if (pending) {
          const replaced = replacePendingCategoryChanges(current.id);
          if (replaced) updateCategoryChangeNotifications(replaced.id, "replaced");
        }
      } else if (pending?.toCategory !== patched.category) {
        if (pending) updateCategoryChangeNotifications(pending.id, "replaced");
        const request = createCategoryChangeRequest({
          businessId: current.id,
          fromCategory: current.category,
          toCategory: patched.category,
          requestedBy: session.userId ?? "",
        });
        publishCategoryChangeRequested({
          recipientUserIds: listMockAccounts()
            .filter((account) => account.role === "admin" && account.active !== false)
            .map((account) => account.id),
          business: next,
          fromCategory: current.category,
          toCategory: patched.category,
          requestId: request.id,
          createdAt: scenarioNow().toISOString(),
        });
      }
    }
    return saved(next);
  },

  async saveService(businessId: string, input: ServiceInput): Promise<BusinessDetail> {
    await ready();
    const current = ownedBusiness(businessId);
    const service = serviceFromInput(current, input);
    const services = input.id
      ? current.services.map((item) => item.id === service.id ? service : item)
      : [...current.services, service];
    return saved({ ...current, services, serviceCount: services.filter((item) => item.active !== false).length });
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
    if (!input.staffId && !scheduleBreaksAreValid(
      (current.breaks ?? []).filter((item) => item.active),
      rules.filter((item) => !item.staffId),
    )) throw new Error("business:invalid_break");
    return saved({ ...current, scheduleRules: rules });
  },

  async saveScheduleDraft(businessId: string, input: ScheduleDraftInput): Promise<BusinessDetail> {
    await ready();
    const current = readableBusiness(businessId);
    if ((current.mode ?? "booking") === "showcase") throw new Error("business:showcase_schedule_hidden");
    const session = currentSession();
    const access = businessAccess(current, session);
    const staff = input.staffId
      ? current.staff?.find((member) => member.id === input.staffId)
      : undefined;
    if (input.staffId && (!staff || !staff.active || (staff.status != null && staff.status !== "active"))) {
      throw new Error("business:invalid_staff");
    }
    if (!input.staffId && !access.owner) throw new Error("business:forbidden");
    if (input.staffId && !access.owner && !access.staff.some((member) => member.id === staff?.id)) {
      throw new Error("business:forbidden");
    }
    const rules = scheduleDraftRules(current, input, staff);
    const existingBreaks = staff?.breaks ?? current.breaks ?? [];
    const breaks = breaksFromInput(
      staff ? { ...current, breaks: existingBreaks } : current,
      input.breaks,
      rules,
      existingBreaks,
    );
    if (!scheduleBreaksAreValid(breaks, rules)) throw new Error("business:invalid_break");
    if (!staff) {
      return saved({
        ...current,
        scheduleRules: [...(current.scheduleRules ?? []).filter((rule) => rule.staffId), ...rules],
        breaks,
      });
    }
    return saved({
      ...current,
      // A defined staff schedule replaces, rather than unions with, business hours.
      scheduleRules: (current.scheduleRules ?? []).filter((rule) => rule.staffId !== staff.id),
      staff: (current.staff ?? []).map((member) => member.id === staff.id
        ? { ...member, scheduleRules: rules, breaks }
        : member),
    });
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
    applyReferralBookingEffects(booking, updated, serverTime.toISOString());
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
      const staff = business.staff?.find((item) => item.id === input.staffId && isActiveStaffMember(item));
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
      id: nextBookingId(),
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
      paymentHoldMinutes: readPolicy().paymentHoldMinutes,
    });
    // D141: manual bookings carry no online payment, deposit or commission —
    // they start confirmed with the full price due at the business. The slot
    // check inside createBookingRecord is the save-time availability recheck.
    const manualBooking: Booking = {
      ...booking,
      status: "confirmed",
      depositAmount: 0,
      paidTotal: 0,
      balanceDueAtBusiness: booking.totalPrice,
      commissionRate: 0,
      paymentExpiresAt: undefined,
      items: booking.items.map((item) => ({
        ...item,
        depositAmount: 0,
        balanceDueAtBusiness: item.servicePrice,
      })),
    };
    writeBookings([...stored, manualBooking]);
    // D146: recorded in the owner's financial statistics (full price,
    // dedicated ledger type) but never in the withdrawable app balance.
    appendLedgerEntries([manualBookingEntry(manualBooking, manualBooking.createdAt)]);
    invalidateBusinessCache();
    if (phone) {
      upsertCustomer({
        businessId,
        phone,
        name: customerName,
        customerId,
        avatarUrl: manualBooking.customerAvatarUrl,
      });
      // MANUAL-5 (D141): the invite SMS is not optional — it always goes
      // out when the phone has no app account (once/rate-limit rules inside).
      maybeSendManualBookingInvite({ business, phone, booking: manualBooking });
    }
    return manualBooking;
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

  async getSettlements(businessId: string) {
    await ready();
    const detail = ownedBusiness(businessId);
    assertBookingMode(detail);
    const bookings = readBookings().filter((booking) => booking.businessId === businessId);
    const entries = readScenario() === "empty" ? [] : ensureLedgerForBookings(bookings);
    return settlementDataForBusiness(detail, entries, bookings);
  },

  async getFoundingInfo(businessId: string): Promise<FoundingInfo | null> {
    await ready();
    const detail = ownedBusiness(businessId);
    assertBookingMode(detail);
    // D144: records are permanent — suspension/category edits never clear this.
    const record = foundingRecordFor(detail.id);
    if (!record) return null;
    return {
      rank: record.rank,
      category: record.category,
      limit: foundingSettingsFor(readPolicy()).limitPerCategory,
    };
  },

  async requestSettlement(businessId: string, input: { method: "card" | "iban"; destination: string }): Promise<SettlementRequest> {
    await ready();
    const detail = ownedBusiness(businessId);
    assertBookingMode(detail);
    const destination = input.method === "card"
      ? normalizeCardNumber(input.destination)
      : normalizeIban(input.destination);
    const valid = input.method === "card" ? isValidCardNumber(destination) : isValidIban(destination);
    if (!valid) throw new Error("settlement:invalid_destination");
    if (pendingSettlementRequest(businessId)) throw new Error("settlement:request_pending");
    const bookings = readBookings().filter((booking) => booking.businessId === businessId);
    const entries = readScenario() === "empty" ? [] : ensureLedgerForBookings(bookings);
    const data = settlementDataForBusiness(detail, entries, bookings);
    if (data.eligibleTotal <= 0) throw new Error("settlement:nothing_to_settle");
    const request: SettlementRequest = {
      id: `settlement-request-${Date.now()}`,
      businessId,
      method: input.method,
      destination,
      amount: data.eligibleTotal,
      status: "pending",
      createdAt: scenarioNow().toISOString(),
    };
    writeSettlementRequests([...readSettlementRequests(), request]);
    return request;
  },
};

export const mockBusinessManagementService: BusinessManagementService = {
  ...mockBusinessManagementServiceImpl,
  createManualBooking: (businessId, input) => withBookingMutationLock(
    async () => mockBusinessManagementServiceImpl.createManualBooking(businessId, input),
  ),
};
