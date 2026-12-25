import type { AssignPackageInput, PackageInput, PackageService } from "../types";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  if (!response.ok) throw new Error(`package: ${response.status}`);
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const apiPackageService: PackageService = {
  list: () => request("/admin/packages"),
  save: (input: PackageInput) => request("/admin/packages", {
    method: "POST",
    body: JSON.stringify(input),
  }),
  listAssignments: () => request("/admin/packages/assignments"),
  getAssignments: (businessId: string) => request(
    `/businesses/${encodeURIComponent(businessId)}/packages/assignments`,
  ),
  assign: (input: AssignPackageInput) => request("/admin/packages/assignments", {
    method: "POST",
    body: JSON.stringify(input),
  }),
  getEntitlements: (businessId: string) => request(
    `/entitlements?businessId=${encodeURIComponent(businessId)}`,
  ),
};
