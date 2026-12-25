export interface CampaignAccount {
  id: string;
  role: string;
  active?: boolean;
  createdAt?: string;
}

function creationTime(account: CampaignAccount): number {
  const value = account.createdAt ? Date.parse(account.createdAt) : Number.NaN;
  return Number.isFinite(value) ? value : Number.POSITIVE_INFINITY;
}

/**
 * The first-N cohort is derived from account creation time, with id as a stable
 * tie-breaker. Active customer accounts only; no device clock or array order is
 * allowed to change the result between reloads.
 */
export function firstNCustomerIds(accounts: readonly CampaignAccount[], limit: number): string[] {
  if (!Number.isInteger(limit) || limit <= 0) return [];
  return accounts
    .filter((account) => account.role === "customer" && account.active !== false)
    .map((account, index) => ({ account, index }))
    .sort((a, b) => {
      const aTime = creationTime(a.account);
      const bTime = creationTime(b.account);
      if (aTime !== bTime) return aTime - bTime;
      return a.account.id.localeCompare(b.account.id) || a.index - b.index;
    })
    .slice(0, limit)
    .map(({ account }) => account.id);
}
