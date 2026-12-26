import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockStaffInvitationService } from "./mock";
import { mockBusinessManagementService } from "../management/mock";
import { mockBookingService } from "../booking/mock";
import { findBusinessDetail } from "@/mocks/businessDirectory";
import { findMockAccountByPhone } from "@/mocks/authAccounts";
import { readStaffInvitations } from "@/mocks/staffInvitations";
import { writeJson } from "@/mocks/store";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};
const owner = { role: "business", userId: "owner-aria", cityId: "tehran", businessId: "aria-beauty" };

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
  writeJson("now", "2025-12-10T09:41:00+03:30");
  writeJson("session", owner);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function invite(phone: string) {
  return mockStaffInvitationService.invite({
    businessId: "aria-beauty",
    name: "همکار جدید",
    phone,
    serviceIds: ["svc-makeup"],
  });
}

describe("staff invitation lifecycle", () => {
  it("requires the OTP and grants management access only after acceptance", async () => {
    const invited = await invite("09121234567");
    const record = readStaffInvitations().find((item) => item.id === invited.invitation.id);
    if (!record) throw new Error("invitation was not stored");
    const account = findMockAccountByPhone("09121234567");
    if (!account) throw new Error("account was not created");
    writeJson("session", { role: "customer", userId: account.id, cityId: "tehran", businessId: null });
    await expect(mockBusinessManagementService.getBusiness("aria-beauty")).rejects.toThrow("business:forbidden");
    await expect(mockBookingService.getSlots({
      businessId: "aria-beauty", serviceId: "svc-makeup", date: "2025-12-11", staffId: invited.invitation.staffId,
    })).resolves.toEqual([]);
    await expect(mockStaffInvitationService.respond({ requestId: record.requestId, code: "0000", decision: "accept" }))
      .rejects.toThrow("staff:invalid_invitation");

    const accepted = await mockStaffInvitationService.respond({
      requestId: record.requestId,
      code: invited.invitation.demoCode ?? "1234",
      decision: "accept",
    });
    expect(accepted.session.role).toBe("staff");
    expect(accepted.session.businessId).toBe("aria-beauty");
    const staff = findBusinessDetail("aria-beauty")?.staff?.find((member) => member.id === invited.invitation.staffId);
    expect(staff).toMatchObject({ active: true, status: "active" });
    writeJson("session", accepted.session);
    await expect(mockBusinessManagementService.getBusiness("aria-beauty")).resolves.toMatchObject({ id: "aria-beauty" });
  });

  it("leaves rejected invitees without staff access", async () => {
    const invited = await invite("09121234568");
    const rejected = await mockStaffInvitationService.respond({
      requestId: invited.invitation.requestId,
      code: invited.invitation.demoCode ?? "1234",
      decision: "reject",
    });
    expect(rejected.session.role).toBe("customer");
    const staff = findBusinessDetail("aria-beauty")?.staff?.find((member) => member.id === invited.invitation.staffId);
    expect(staff).toMatchObject({ active: false, status: "rejected" });
    writeJson("session", rejected.session);
    await expect(mockBusinessManagementService.getBusiness("aria-beauty")).rejects.toThrow("business:forbidden");
  });

  it("supports owner resend and cancellation without reviving an old request", async () => {
    const first = await invite("09121234569");
    const second = await mockStaffInvitationService.resend("aria-beauty", first.invitation.staffId);
    expect(second.invitation.requestId).not.toBe(first.invitation.requestId);
    await expect(mockStaffInvitationService.respond({
      requestId: first.invitation.requestId,
      code: first.invitation.demoCode ?? "1234",
      decision: "accept",
    })).rejects.toThrow("staff:invalid_invitation");
    await mockStaffInvitationService.cancel("aria-beauty", first.invitation.staffId);
    const staff = findBusinessDetail("aria-beauty")?.staff?.find((member) => member.id === first.invitation.staffId);
    expect(staff).toMatchObject({ active: false, status: "cancelled" });
    await expect(mockStaffInvitationService.get(second.invitation.requestId)).resolves.toMatchObject({ status: "cancelled" });
  });
});
