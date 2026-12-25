import { useState } from "react";
import { AdminSection } from "@/components/admin/AdminSection";
import { AdminState } from "@/components/admin/AdminState";
import { AdminCell, AdminTable } from "@/components/admin/AdminTable";
import { Button } from "@/components/base/Button";
import { EmptyState } from "@/components/base/EmptyState";
import { Input } from "@/components/base/Input";
import { StatusBadge } from "@/components/base/StatusBadge";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { firstNCustomerIds } from "@/lib/campaigns";
import { formatNumber } from "@/lib/format";
import { adminService, campaignService } from "@/services";
import type { AdminUser, Campaign } from "@/types/models";

function campaignError(reason: unknown): string {
  const code = reason instanceof Error ? reason.message : "";
  if (code.includes("limit_below_used")) return t("admin.campaigns.limitBelowUsed");
  if (code.includes("limit_reached")) return t("admin.campaigns.limitReached");
  if (code.includes("not_eligible")) return t("admin.campaigns.notEligible");
  if (code.includes("inactive")) return t("admin.campaigns.inactiveError");
  if (code.includes("customer_required")) return t("admin.campaigns.customerRequired");
  return t("admin.campaigns.saveError");
}

function CampaignForm({ onSaved }: { onSaved: () => void }) {
  const [title, setTitle] = useState("");
  const [limit, setLimit] = useState("1");
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const save = async () => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await campaignService.save({ title, limit: Number(limit), active });
      setTitle("");
      setLimit("1");
      setMessage(t("admin.common.saved"));
      onSaved();
    } catch (reason) {
      setError(campaignError(reason));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-4 rounded-lg border border-border bg-surface p-4 md:grid-cols-3">
      <Input label={t("admin.campaigns.formTitle")} value={title} onChange={(event) => setTitle(event.target.value)} />
      <Input label={t("admin.campaigns.limit")} type="number" min={1} step={1} value={limit} onChange={(event) => setLimit(event.target.value)} dir="ltr" />
      <label className="flex items-center gap-2 text-small text-text">
        <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />
        {t("admin.campaigns.active")}
      </label>
      <Button onClick={() => void save()} disabled={saving || !title.trim() || !Number.isInteger(Number(limit)) || Number(limit) <= 0}>
        {saving ? t("common.loading") : t("admin.campaigns.create")}
      </Button>
      {message ? <p role="status" className="text-small text-success">{message}</p> : null}
      {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
    </div>
  );
}

function CampaignRow({ campaign, users, onSaved }: { campaign: Campaign; users: AdminUser[]; onSaved: () => void }) {
  const [title, setTitle] = useState(campaign.title);
  const [limit, setLimit] = useState(String(campaign.limit));
  const [active, setActive] = useState(campaign.active);
  const [customerId, setCustomerId] = useState("");
  const [saving, setSaving] = useState(false);
  const [redeeming, setRedeeming] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const eligible = new Set(firstNCustomerIds(users, campaign.limit));
  const customers = users.filter((user) => user.role === "customer" && user.active !== false && eligible.has(user.id));
  const remaining = Math.max(0, campaign.limit - campaign.usedCount);

  const save = async () => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await campaignService.save({ id: campaign.id, title, limit: Number(limit), active });
      setMessage(t("admin.common.saved"));
      onSaved();
    } catch (reason) {
      setError(campaignError(reason));
    } finally {
      setSaving(false);
    }
  };

  const redeem = async () => {
    setRedeeming(true);
    setError("");
    setMessage("");
    try {
      if (!customerId) {
        setError(t("admin.campaigns.customerRequired"));
        return;
      }
      await campaignService.redeem(campaign.id, customerId);
      setCustomerId("");
      setMessage(t("admin.campaigns.recorded"));
      onSaved();
    } catch (reason) {
      setError(campaignError(reason));
    } finally {
      setRedeeming(false);
    }
  };

  return (
    <tr>
      <AdminCell><Input label={t("admin.campaigns.formTitle")} value={title} onChange={(event) => setTitle(event.target.value)} /></AdminCell>
      <AdminCell><Input label={t("admin.campaigns.limit")} type="number" min={1} step={1} value={limit} onChange={(event) => setLimit(event.target.value)} dir="ltr" /></AdminCell>
      <AdminCell>
        <p>{t("admin.campaigns.used")}: {formatNumber(campaign.usedCount)}</p>
        <p className="mt-1 text-text-muted">{t("admin.campaigns.remaining")}: {formatNumber(remaining)}</p>
      </AdminCell>
      <AdminCell>
        <label className="flex items-center gap-2 text-small">
          <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />
          {t(active ? "admin.campaigns.active" : "admin.campaigns.inactive")}
        </label>
        <StatusBadge tone={active ? "success" : "danger"}>{t(active ? "admin.campaigns.active" : "admin.campaigns.inactive")}</StatusBadge>
      </AdminCell>
      <AdminCell>
        <select aria-label={t("admin.campaigns.customer")} className="ui-field w-full" value={customerId} onChange={(event) => setCustomerId(event.target.value)} disabled={customers.length === 0}>
          <option value="">{t("admin.campaigns.customer")}</option>
          {customers.map((user) => <option key={user.id} value={user.id}>{user.name || user.phone} · {user.phone}</option>)}
        </select>
        {customers.length === 0 ? <p className="mt-1 text-small text-text-muted">{t("admin.campaigns.noCustomers")}</p> : null}
      </AdminCell>
      <AdminCell>
        <div className="flex min-w-44 flex-col gap-2">
          <Button size="sm" onClick={() => void save()} disabled={saving || !title.trim() || !Number.isInteger(Number(limit)) || Number(limit) <= 0}>
            {saving ? t("common.loading") : t("admin.campaigns.save")}
          </Button>
          <Button size="sm" variant="soft" onClick={() => void redeem()} disabled={redeeming || campaign.usedCount >= campaign.limit}>
            {redeeming ? t("common.loading") : t("admin.campaigns.redeem")}
          </Button>
          {message ? <p role="status" className="text-small text-success">{message}</p> : null}
          {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
        </div>
      </AdminCell>
    </tr>
  );
}

export function AdminCampaigns() {
  const resource = useAdminData("campaigns", async () => {
    const [items, users] = await Promise.all([campaignService.list(), adminService.getUsers()]);
    return { items, users };
  });
  return (
    <AdminSection title={t("admin.campaigns.title")} description={t("admin.campaigns.description")}>
      <AdminState resource={resource}>
        {({ items, users }, reload) => (
          <>
            <CampaignForm onSaved={reload} />
            <p className="text-small text-text-muted">{t("admin.campaigns.firstN")} {t("admin.campaigns.oneRedemption")}</p>
            {items.length === 0 ? <EmptyState message={t("admin.campaigns.empty")} /> : (
              <AdminTable headers={[t("admin.campaigns.formTitle"), t("admin.campaigns.limit"), t("admin.campaigns.used"), t("admin.common.status"), t("admin.campaigns.customer"), t("admin.common.actions")]}>
                {items.map((campaign) => <CampaignRow key={campaign.id} campaign={campaign} users={users} onSaved={reload} />)}
              </AdminTable>
            )}
          </>
        )}
      </AdminState>
    </AdminSection>
  );
}
