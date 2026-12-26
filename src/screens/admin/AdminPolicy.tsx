import { useState } from "react";
import { AdminSection } from "@/components/admin/AdminSection";
import { AdminState } from "@/components/admin/AdminState";
import { Button } from "@/components/base/Button";
import { Input } from "@/components/base/Input";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { adminService } from "@/services";
import type { PlatformPolicy } from "@/types/models";

function PolicyForm({ policy, onSaved }: { policy: PlatformPolicy; onSaved: () => void }) {
  const [value, setValue] = useState<PlatformPolicy>(policy);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  const patch = (key: keyof PlatformPolicy, next: string) => {
    setValue((current) => ({ ...current, [key]: Number(next) }));
  };

  const save = async () => {
    setSaving(true);
    setMessage("");
    setError(false);
    try {
      await adminService.updatePolicy(value);
      setMessage(t("admin.common.saved"));
      onSaved();
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  const field = (key: keyof PlatformPolicy, label: string) => (
    <Input
      label={label}
      type="number"
      value={String(value[key])}
      onChange={(event) => patch(key, event.target.value)}
      dir="ltr"
    />
  );

  return (
    <div className="flex flex-col gap-4">
      <p className="rounded-lg border border-border bg-surface-2 p-4 text-body text-text">{t("admin.policy.newBookings")}</p>
      <div className="grid gap-4 rounded-lg border border-border bg-surface p-4 md:grid-cols-2 xl:grid-cols-3">
        {field("cancellationFreeHours", t("admin.policy.cancellationFreeHours"))}
        {field("depositRefundPercent", t("admin.policy.depositRefundPercent"))}
        {field("noShowRefundPercent", t("admin.policy.noShowRefundPercent"))}
        {field("commissionRateDefault", t("admin.policy.commissionDefault"))}
        {field("paymentHoldMinutes", t("admin.policy.paymentHoldMinutes"))}
      </div>
      <label className="flex items-center gap-3 rounded-lg border border-border bg-surface p-4 text-body text-text">
        <input
          type="checkbox"
          checked={value.businessDocumentRequired}
          onChange={(event) => setValue((current) => ({ ...current, businessDocumentRequired: event.target.checked }))}
        />
        {t("admin.policy.businessDocumentRequired")}
      </label>
      <fieldset className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4">
        <legend className="px-2 text-body font-bold text-text">{t("admin.policy.depositLimits")}</legend>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {field("depositMinPercent", t("admin.policy.percentMin"))}
          {field("depositMaxPercent", t("admin.policy.percentMax"))}
          {field("depositMinFixed", t("admin.policy.fixedMin"))}
          {field("depositMaxFixed", t("admin.policy.fixedMax"))}
        </div>
      </fieldset>
      {message ? <p role="status" className="text-small text-success">{message}</p> : null}
      {error ? <p role="alert" className="text-small text-danger">{t("admin.common.error")}</p> : null}
      <Button onClick={() => void save()} disabled={saving}>{saving ? t("common.loading") : t("admin.common.save")}</Button>
    </div>
  );
}

export function AdminPolicy() {
  const resource = useAdminData("policy", () => adminService.getPolicy());
  return (
    <AdminSection title={t("admin.policy.title")} description={t("admin.policy.description")}>
      <AdminState resource={resource}>
        {(policy, reload) => <PolicyForm key={JSON.stringify(policy)} policy={policy} onSaved={reload} />}
      </AdminState>
    </AdminSection>
  );
}
