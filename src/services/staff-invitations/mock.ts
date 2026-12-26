import { findBusinessDetail, listBusinessDetails } from "@/mocks/businessDirectory";
import { listMockAccounts, saveMockAccount, type MockAccount } from "@/mocks/authAccounts";
import { readBusinessMode } from "@/mocks/modeStore";
import { readScenario, scenarioDelay, scenarioNow } from "@/mocks/scenario";
import { readJson } from "@/mocks/store";
import { writeBusinessDetail } from "@/mocks/businessStore";
import {
  findStaffInvitation,
  nextInvitationId,
  publicInvitation,
  readStaffInvitations,
  writeStaffInvitations,
  type StaffInvitationRecord,
} from "@/mocks/staffInvitations";
import { invalidateBusinessCache } from "@/lib/businessCache";
import { invalidateHomeCache } from "@/lib/homeCache";
import { businessAccess, isActiveStaffMember, scopeBusinessPayload } from "@/lib/businessAccess";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import { publishStaffInvitationNotification } from "@/lib/notifications";
import type { BusinessDetail, Session, Staff, StaffInvitationStatus } from "@/types/models";
import type {
  AuthResult,
  InviteStaffInput,
  StaffInvitationResponseInput,
  StaffInvitationService,
  StaffInvitationResult,
} from "../types";
import { guestSession } from "../session/defaults";

const OTP_TTL_MS = 5 * 60 * 1000;
const DEMO_OTP = "1234";

function currentSession(): Session {
  return readJson<Session>("session", guestSession());
}

async function ready(): Promise<void> {
  if (readScenario() === "error") throw new Error("scenario: error");
  await scenarioDelay();
}

function sessionFor(account: MockAccount): Session {
  return {
    role: account.role,
    userId: account.id,
    cityId: account.cityId,
    citySelected: account.citySelected === true,
    neighborhoodId: account.neighborhoodId ?? null,
    phone: account.phone,
    name: account.name,
    avatarUrl: account.avatarUrl ?? null,
    addressText: account.addressText ?? "",
    lat: account.lat ?? null,
    lng: account.lng ?? null,
    passwordSet: Boolean(account.password),
    businessId: account.businessId ?? null,
    businessMode: account.businessId
      ? readBusinessMode(account.businessId, account.businessMode ?? "booking")
      : account.businessMode ?? null,
  };
}

function result(account: MockAccount): AuthResult {
  return { session: sessionFor(account), isNewUser: false };
}

function ownedBusiness(businessId: string): BusinessDetail {
  const detail = findBusinessDetail(businessId);
  if (!detail) throw new Error("business:not_found");
  const session = currentSession();
  if (!businessAccess(detail, session).owner) throw new Error("business:forbidden");
  return { ...detail, mode: readBusinessMode(detail.id, detail.mode ?? "booking") };
}

function persistBusiness(detail: BusinessDetail): BusinessDetail {
  writeBusinessDetail(detail);
  invalidateBusinessCache();
  invalidateHomeCache();
  return scopeBusinessPayload(detail, currentSession(), []);
}

function accountByPhone(phone: string): MockAccount | undefined {
  const normalized = normalizePhone(phone);
  return listMockAccounts().find((account) => normalizePhone(account.phone) === normalized);
}

function ensureAccount(input: InviteStaffInput): MockAccount {
  const phone = normalizePhone(input.phone);
  let account = accountByPhone(phone);
  if (!account) {
    account = {
      id: nextInvitationId("user"),
      name: input.name.trim(),
      role: "customer",
      cityId: "tehran",
      citySelected: false,
      phone,
      businessId: null,
      businessMode: null,
      active: true,
      createdAt: scenarioNow().toISOString(),
    };
    saveMockAccount(account);
  }
  if (account.role === "business" || account.role === "admin") {
    throw new Error("staff:account_not_eligible");
  }
  if (account.role === "staff" && account.businessId && account.businessId !== input.businessId) {
    throw new Error("staff:already_assigned");
  }
  return account;
}

function newInvitation(
  detail: BusinessDetail,
  staff: Staff,
  account: MockAccount,
  status: StaffInvitationStatus = "invited",
): StaffInvitationRecord {
  const now = scenarioNow();
  return {
    id: nextInvitationId("invitation"),
    businessId: detail.id,
    staffId: staff.id,
    userId: account.id,
    name: staff.name,
    phone: staff.phone ?? account.phone,
    status,
    requestId: nextInvitationId("staff-request"),
    code: DEMO_OTP,
    expiresAt: new Date(now.getTime() + OTP_TTL_MS).toISOString(),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
}

function saveInvitation(record: StaffInvitationRecord): void {
  const records = readStaffInvitations();
  const index = records.findIndex((item) => item.id === record.id);
  writeStaffInvitations(index >= 0
    ? records.map((item) => item.id === record.id ? record : item)
    : [...records, record]);
}

function notify(
  detail: BusinessDetail,
  staff: Staff,
  account: MockAccount,
  status: StaffInvitationStatus,
): void {
  publishStaffInvitationNotification({
    recipientUserId: account.id,
    business: detail,
    staff,
    status,
    createdAt: scenarioNow().toISOString(),
  });
}

function invitationResult(detail: BusinessDetail, record: StaffInvitationRecord): StaffInvitationResult {
  return { business: persistBusiness(detail), invitation: publicInvitation(record, true) };
}

function validateServices(detail: BusinessDetail, serviceIds: readonly string[]): string[] {
  const ids = [...new Set(serviceIds)];
  if (ids.some((id) => !detail.services.some((service) => service.id === id))) {
    throw new Error("business:invalid_staff");
  }
  return ids;
}

export const mockStaffInvitationService: StaffInvitationService = {
  async invite(input: InviteStaffInput): Promise<StaffInvitationResult> {
    await ready();
    const detail = ownedBusiness(input.businessId);
    const name = input.name.trim();
    const phone = normalizePhone(input.phone);
    if (!name || !isValidPhone(phone)) throw new Error("business:invalid_phone");
    const account = ensureAccount({ ...input, phone });
    const serviceIds = validateServices(detail, input.serviceIds);
    const existing = (detail.staff ?? []).find((member) =>
      member.userId === account.id || (member.phone && normalizePhone(member.phone) === phone));
    if (existing && isActiveStaffMember(existing)) throw new Error("staff:already_active");
    const staffId = existing?.id ?? nextInvitationId("staff");
    const staff: Staff = {
      ...existing,
      id: staffId,
      businessId: detail.id,
      userId: account.id,
      name,
      phone,
      active: false,
      status: "invited",
      serviceIds,
      permissions: ["own_bookings"],
      scheduleRules: existing?.scheduleRules,
      breaks: existing?.breaks,
    };
    const record = newInvitation(detail, staff, account);
    staff.invitationId = record.id;
    const next: BusinessDetail = {
      ...detail,
      staff: [...(detail.staff ?? []).filter((member) => member.id !== staff.id), staff],
    };
    saveInvitation(record);
    notify(next, staff, account, "invited");
    return invitationResult(next, record);
  },

  async resend(businessId: string, staffId: string): Promise<StaffInvitationResult> {
    await ready();
    const detail = ownedBusiness(businessId);
    const staff = (detail.staff ?? []).find((member) => member.id === staffId);
    if (!staff) throw new Error("business:staff_not_found");
    if (isActiveStaffMember(staff)) throw new Error("staff:already_active");
    const account = listMockAccounts().find((item) => item.id === staff.userId)
      ?? accountByPhone(staff.phone ?? "");
    if (!account) throw new Error("staff:account_not_found");
    const previous = readStaffInvitations().find((record) => record.id === staff.invitationId);
    if (previous?.status === "invited") {
      saveInvitation({ ...previous, status: "cancelled", updatedAt: scenarioNow().toISOString() });
    }
    const nextStaff: Staff = { ...staff, active: false, status: "invited" };
    const record = newInvitation(detail, nextStaff, account);
    nextStaff.invitationId = record.id;
    const next: BusinessDetail = {
      ...detail,
      staff: (detail.staff ?? []).map((member) => member.id === staff.id ? nextStaff : member),
    };
    saveInvitation(record);
    notify(next, nextStaff, account, "invited");
    return invitationResult(next, record);
  },

  async cancel(businessId: string, staffId: string): Promise<BusinessDetail> {
    await ready();
    const detail = ownedBusiness(businessId);
    const staff = (detail.staff ?? []).find((member) => member.id === staffId);
    if (!staff) throw new Error("business:staff_not_found");
    if (isActiveStaffMember(staff) || (staff.status != null && staff.status === "active" && staff.active)) {
      throw new Error("staff:invitation_not_pending");
    }
    const account = listMockAccounts().find((item) => item.id === staff.userId);
    const previous = readStaffInvitations().find((record) => record.id === staff.invitationId);
    if (previous) saveInvitation({ ...previous, status: "cancelled", updatedAt: scenarioNow().toISOString() });
    const nextStaff: Staff = { ...staff, active: false, status: "cancelled" };
    const next: BusinessDetail = {
      ...detail,
      staff: (detail.staff ?? []).map((member) => member.id === staff.id ? nextStaff : member),
    };
    if (account) notify(next, nextStaff, account, "cancelled");
    return persistBusiness(next);
  },

  async get(requestId: string) {
    await ready();
    const record = findStaffInvitation(requestId);
    if (!record) throw new Error("staff:invitation_not_found");
    const detail = findBusinessDetail(record.businessId);
    if (!detail) throw new Error("staff:invitation_not_found");
    return {
      businessId: detail.id,
      businessName: detail.name,
      name: record.name,
      phone: record.phone,
      status: record.status,
    };
  },

  async respond(input: StaffInvitationResponseInput): Promise<AuthResult> {
    await ready();
    const record = findStaffInvitation(input.requestId);
    if (!record || record.status !== "invited" || record.code !== input.code.trim()
      || Date.parse(record.expiresAt) <= scenarioNow().getTime()) {
      throw new Error("staff:invalid_invitation");
    }
    const detail = findBusinessDetail(record.businessId);
    const staff = detail?.staff?.find((member) => member.id === record.staffId);
    const account = listMockAccounts().find((item) => item.id === record.userId)
      ?? accountByPhone(record.phone);
    if (!detail || !staff || !account) throw new Error("staff:invitation_not_found");
    if (input.decision === "accept") {
      const assignedElsewhere = listBusinessDetails().some((business) => business.id !== detail.id
        && business.staff?.some((member) => member.userId === account.id && isActiveStaffMember(member)));
      if (assignedElsewhere || (account.role === "staff" && account.businessId
        && account.businessId !== detail.id)) throw new Error("staff:already_assigned");
      const nextStaff: Staff = { ...staff, userId: account.id, active: true, status: "active" };
      const next: BusinessDetail = {
        ...detail,
        staff: (detail.staff ?? []).map((member) => member.id === staff.id ? nextStaff : member),
      };
      const nextAccount: MockAccount = {
        ...account,
        role: "staff",
        businessId: detail.id,
        businessMode: readBusinessMode(detail.id, account.businessMode ?? "booking"),
        name: account.name || staff.name,
        active: true,
      };
      saveMockAccount(nextAccount);
      saveInvitation({ ...record, status: "active", updatedAt: scenarioNow().toISOString() });
      writeBusinessDetail(next);
      invalidateBusinessCache();
      invalidateHomeCache();
      notify(next, nextStaff, nextAccount, "active");
      return result(nextAccount);
    }
    if (input.decision !== "reject") throw new Error("staff:invalid_invitation");
    const nextStaff: Staff = { ...staff, active: false, status: "rejected" };
    const next: BusinessDetail = {
      ...detail,
      staff: (detail.staff ?? []).map((member) => member.id === staff.id ? nextStaff : member),
    };
    saveInvitation({ ...record, status: "rejected", updatedAt: scenarioNow().toISOString() });
    writeBusinessDetail(next);
    invalidateBusinessCache();
    invalidateHomeCache();
    notify(next, nextStaff, account, "rejected");
    return result(account);
  },
};
