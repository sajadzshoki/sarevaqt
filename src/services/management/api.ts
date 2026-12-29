import { invalidateBusinessCache } from "@/lib/businessCache";
import { invalidateHomeCache } from "@/lib/homeCache";
import type { Booking, BusinessCustomer, BusinessDetail, FinanceData, FinancePeriod, FoundingInfo, SettlementRequest } from "@/types/models";
import type {
  AddBusinessCustomerInput,
  BusinessManagementService,
  BusinessUpdateInput,
  CreateBusinessInput,
  CreateManualBookingInput,
  ScheduleDraftInput,
  ScheduleRuleInput,
  ServiceInput,
  StaffInput,
} from "../types";

async function request<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`business_management: ${response.status}`);
  const data = (await response.json()) as T;
  if (method !== "GET") {
    invalidateBusinessCache();
    invalidateHomeCache();
  }
  return data;
}

const path = (businessId: string) => `/api/businesses/${encodeURIComponent(businessId)}/manage`;

export const apiBusinessManagementService: BusinessManagementService = {
  createBusiness: (input: CreateBusinessInput) => request<BusinessDetail>("/api/businesses", "POST", input),
  getBusiness: (businessId) => request<BusinessDetail>(path(businessId)),
  updateBusiness: (businessId, input: BusinessUpdateInput) => request<BusinessDetail>(path(businessId), "PATCH", input),
  saveService: (businessId, input: ServiceInput) => request<BusinessDetail>(
    `${path(businessId)}/services${input.id ? `/${encodeURIComponent(input.id)}` : ""}`, input.id ? "PATCH" : "POST", input,
  ),
  saveSchedule: (businessId, input: ScheduleRuleInput) => request<BusinessDetail>(
    `${path(businessId)}/schedule${input.id ? `/${encodeURIComponent(input.id)}` : ""}`, input.id ? "PATCH" : "POST", input,
  ),
  saveScheduleDraft: (businessId, input: ScheduleDraftInput) => request<BusinessDetail>(
    `${path(businessId)}/schedule/draft`, "PUT", input,
  ),
  saveStaff: (businessId, input: StaffInput) => request<BusinessDetail>(
    `${path(businessId)}/staff${input.id ? `/${encodeURIComponent(input.id)}` : ""}`, input.id ? "PATCH" : "POST", input,
  ),
  getAppointments: (businessId, date) => request<Booking[]>(
    `${path(businessId)}/appointments${date ? `?date=${encodeURIComponent(date)}` : ""}`,
  ),
  updateBookingStatus: (businessId, bookingId, status) => request<Booking>(
    `${path(businessId)}/appointments/${encodeURIComponent(bookingId)}/status`, "PATCH", { status },
  ),
  createManualBooking: (businessId, input: CreateManualBookingInput) => request<Booking>(
    `${path(businessId)}/appointments`, "POST", input,
  ),
  listCustomers: (businessId) => request<BusinessCustomer[]>(`${path(businessId)}/customers`),
  addCustomer: (businessId, input: AddBusinessCustomerInput) => request<BusinessCustomer>(
    `${path(businessId)}/customers`, "POST", input,
  ),
  getFinance: (businessId, period: FinancePeriod = "month") => request<FinanceData>(
    `${path(businessId)}/finance?period=${period}`,
  ),
  getSettlements: (businessId) => request(`${path(businessId)}/settlements`),
  requestSettlement: (businessId, input) => request<SettlementRequest>(`${path(businessId)}/settlements/requests`, "POST", input),
  getFoundingInfo: (businessId) => request<FoundingInfo | null>(`${path(businessId)}/founding`),
};
