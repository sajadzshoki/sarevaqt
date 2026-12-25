import { useState } from "react";
import { AdminSection } from "@/components/admin/AdminSection";
import { AdminState } from "@/components/admin/AdminState";
import { AdminCell, AdminTable } from "@/components/admin/AdminTable";
import { Button } from "@/components/base/Button";
import { Input } from "@/components/base/Input";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { cancellationPolicyForBusiness } from "@/lib/booking";
import { adminService } from "@/services";
import type {
  BusinessDetail,
  BusinessStatus,
  CancellationPolicy,
  PlatformPolicy,
} from "@/types/models";

function BusinessRow({
  business,
  platformPolicy,
  onSaved,
}: {
  business: BusinessDetail;
  platformPolicy: PlatformPolicy;
  onSaved: () => void;
}) {
  const [name, setName] = useState(business.name);
  const [category, setCategory] = useState(business.category);
  const [status, setStatus] = useState<BusinessStatus>(business.status ?? "active");
  const [override, setOverride] = useState(business.commissionRateOverride?.toString() ?? "");
  const [inheritPolicy, setInheritPolicy] = useState(business.cancellationPolicy == null);
  const [cancellationPolicy, setCancellationPolicy] = useState<CancellationPolicy>(() => ({
    ...cancellationPolicyForBusiness(business, platformPolicy),
  }));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  const patchPolicy = (key: keyof CancellationPolicy, next: string) => {
    setCancellationPolicy((current) => ({ ...current, [key]: Number(next) }));
  };

  const save = async () => {
    setSaving(true);
    setMessage("");
    setError(false);
    try {
      await adminService.updateBusiness(business.id, {
        name,
        category,
        status,
        commissionRateOverride: override.trim() ? Number(override) : null,
        cancellationPolicy: inheritPolicy ? null : cancellationPolicy,
      });
      setMessage(t("admin.common.saved"));
      onSaved();
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  const policyField = (key: keyof CancellationPolicy, label: string) => (
    <Input
      label={label}
      type="number"
      value={String(cancellationPolicy[key])}
      onChange={(event) => patchPolicy(key, event.target.value)}
      disabled={inheritPolicy}
      dir="ltr"
    />
  );

  return (
    <tr>
      <AdminCell><Input label={t("admin.common.name")} value={name} onChange={(event) => setName(event.target.value)} /></AdminCell>
      <AdminCell><Input label={t("admin.businesses.category")} value={category} onChange={(event) => setCategory(event.target.value)} /></AdminCell>
      <AdminCell>
        <select aria-label={t("admin.common.status")} className="ui-field w-full" value={status} onChange={(event) => setStatus(event.target.value as BusinessStatus)}>
          <option value="active">{t("admin.common.active")}</option>
          <option value="inactive">{t("admin.common.inactive")}</option>
        </select>
      </AdminCell>
      <AdminCell>
        <Input
          label={t("admin.common.override")}
          type="number"
          min={0}
          max={100}
          value={override}
          onChange={(event) => setOverride(event.target.value)}
          helperText={t("admin.businesses.commissionHint")}
          disabled={(business.mode ?? "booking") === "showcase"}
        />
      </AdminCell>
      <AdminCell>
        <fieldset className="flex min-w-64 flex-col gap-2" disabled={inheritPolicy}>
          <legend className="mb-1 text-small font-bold text-text">{t("admin.businesses.cancellation")}</legend>
          {policyField("freeWindowHours", t("admin.policy.cancellationFreeHours"))}
          {policyField("depositRefundPercent", t("admin.policy.depositRefundPercent"))}
          {policyField("noShowRefundPercent", t("admin.policy.noShowRefundPercent"))}
        </fieldset>
        <label className="mt-2 flex items-center gap-2 text-small text-text">
          <input
            type="checkbox"
            checked={inheritPolicy}
            onChange={(event) => setInheritPolicy(event.target.checked)}
          />
          {t("admin.businesses.usePlatformPolicy")}
        </label>
      </AdminCell>
      <AdminCell>
        <div className="flex flex-col gap-2">
          <Button size="sm" onClick={() => void save()} disabled={saving}>{saving ? t("common.loading") : t("admin.common.save")}</Button>
          {message ? <p role="status" className="text-success">{message}</p> : null}
          {error ? <p role="alert" className="text-danger">{t("admin.common.error")}</p> : null}
        </div>
      </AdminCell>
    </tr>
  );
}

export function AdminBusinesses() {
  const resource = useAdminData("businesses", () => Promise.all([
    adminService.getBusinesses(),
    adminService.getPolicy(),
  ]));
  return (
    <AdminSection title={t("admin.businesses.title")} description={t("admin.businesses.description")}>
      <AdminState resource={resource} isEmpty={([businesses]) => businesses.length === 0}>
        {([businesses, platformPolicy], reload) => (
          <AdminTable headers={[
            t("admin.common.name"),
            t("admin.businesses.category"),
            t("admin.common.status"),
            t("admin.common.override"),
            t("admin.businesses.cancellation"),
            t("admin.common.actions"),
          ]}>
            {businesses.map((business) => (
              <BusinessRow key={business.id} business={business} platformPolicy={platformPolicy} onSaved={reload} />
            ))}
          </AdminTable>
        )}
      </AdminState>
    </AdminSection>
  );
}
