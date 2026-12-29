import type { AssignPackageInput, PackageInput, PackageService } from "../types";
import { apiRequest } from "../http";

export const apiPackageService: PackageService = {
  list: () => apiRequest("/admin/packages"),
  save: (input: PackageInput) => apiRequest("/admin/packages", { method: "POST", body: input }),
  listAssignments: () => apiRequest("/admin/packages/assignments"),
  getAssignments: (businessId: string) => apiRequest(
    `/businesses/${encodeURIComponent(businessId)}/packages/assignments`,
  ),
  assign: (input: AssignPackageInput) => apiRequest("/admin/packages/assignments", {
    method: "POST",
    body: input,
  }),
  getEntitlements: (businessId: string) => apiRequest(
    `/entitlements?businessId=${encodeURIComponent(businessId)}`,
  ),
};
