import type { BusinessDetail, StaffInvitationDetails } from "@/types/models";
import type {
  AuthResult,
  InviteStaffInput,
  StaffInvitationResponseInput,
  StaffInvitationService,
  StaffInvitationResult,
} from "../types";

async function request<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`staff_invitation: ${response.status}`);
  return (await response.json()) as T;
}

const businessPath = (businessId: string) => `/api/businesses/${encodeURIComponent(businessId)}/manage/staff`;

export const apiStaffInvitationService: StaffInvitationService = {
  invite: (input: InviteStaffInput) => request<StaffInvitationResult>(
    `${businessPath(input.businessId)}/invitations`, "POST", input,
  ),
  resend: (businessId, staffId) => request<StaffInvitationResult>(
    `${businessPath(businessId)}/${encodeURIComponent(staffId)}/invitations/resend`, "POST",
  ),
  cancel: (businessId, staffId) => request<BusinessDetail>(
    `${businessPath(businessId)}/${encodeURIComponent(staffId)}/invitations/cancel`, "POST",
  ),
  get: (requestId) => request<StaffInvitationDetails>(
    `/api/staff-invitations/${encodeURIComponent(requestId)}`,
  ),
  respond: (input: StaffInvitationResponseInput) => request<AuthResult>(
    `/api/staff-invitations/${encodeURIComponent(input.requestId)}/respond`, "POST", input,
  ),
};
