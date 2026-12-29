import type { BusinessDetail, StaffInvitationDetails } from "@/types/models";
import type {
  AuthResult,
  InviteStaffInput,
  StaffInvitationResponseInput,
  StaffInvitationService,
  StaffInvitationResult,
} from "../types";
import { apiRequest } from "../http";

const businessPath = (businessId: string) => `/businesses/${encodeURIComponent(businessId)}/manage/staff`;

export const apiStaffInvitationService: StaffInvitationService = {
  invite: (input: InviteStaffInput) => apiRequest<StaffInvitationResult>(
    `${businessPath(input.businessId)}/invitations`, { method: "POST", body: input },
  ),
  resend: (businessId, staffId) => apiRequest<StaffInvitationResult>(
    `${businessPath(businessId)}/${encodeURIComponent(staffId)}/invitations/resend`, { method: "POST" },
  ),
  cancel: (businessId, staffId) => apiRequest<BusinessDetail>(
    `${businessPath(businessId)}/${encodeURIComponent(staffId)}/invitations/cancel`, { method: "POST" },
  ),
  get: (requestId) => apiRequest<StaffInvitationDetails>(
    `/staff-invitations/${encodeURIComponent(requestId)}`,
  ),
  respond: (input: StaffInvitationResponseInput) => apiRequest<AuthResult>(
    `/staff-invitations/${encodeURIComponent(input.requestId)}/respond`, { method: "POST", body: input },
  ),
};
