import { IconDeviceFloppy } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import {
  AdminButton,
  AdminPageHeader,
  AdminPanel,
  useAdminToast,
} from "@/components/admin/AdminPrimitives";
import {
  AdminMoneyInput,
  AdminPercentInput,
  AdminSwitch,
  AdminTextInput,
} from "@/components/admin/AdminFormDrawer";
import { AdminState } from "@/components/admin/AdminState";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { adminService } from "@/services";
import type { PlatformPolicy } from "@/types/models";
import { adminErrorMessage } from "./adminErrors";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <AdminPanel className="flex flex-col gap-4 p-5">
    <h2 className="text-sm font-extrabold">{title}</h2>
    {children}
  </AdminPanel>;
}

function PolicyForm({ policy, onSaved }: { policy: PlatformPolicy; onSaved: () => void }) {
  const { showToast } = useAdminToast();
  const [value, setValue] = useState<PlatformPolicy>(policy);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof PlatformPolicy, string>>>({});

  const patch = (next: Partial<PlatformPolicy>) => setValue((current) => ({ ...current, ...next }));

  const save = async () => {
    const nextErrors: Partial<Record<keyof PlatformPolicy, string>> = {};
    if (!Number.isFinite(value.cancellationFreeHours) || value.cancellationFreeHours < 0) {
      nextErrors.cancellationFreeHours = t("admin.policy.cancellationFreeHours");
    }
    for (const key of ["depositRefundPercent", "noShowRefundPercent", "commissionRateDefault", "depositMinPercent", "depositMaxPercent"] as const) {
      if (!Number.isFinite(value[key]) || value[key] < 0 || value[key] > 100) nextErrors[key] = t("admin.policy.title");
    }
    if (value.depositMinPercent > value.depositMaxPercent) nextErrors.depositMaxPercent = t("admin.policy.percentMax");
    if (!Number.isInteger(value.paymentHoldMinutes) || value.paymentHoldMinutes < 0 || value.paymentHoldMinutes > 1440) {
      nextErrors.paymentHoldMinutes = t("admin.policy.paymentHoldMinutes");
    }
    if (value.depositMinFixed < 0 || value.depositMaxFixed < value.depositMinFixed) {
      nextErrors.depositMaxFixed = t("admin.policy.fixedMax");
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSaving(true);
    try {
      await adminService.updatePolicy(value);
      showToast({ title: t("admin.common.saved"), tone: "success" });
      onSaved();
    } catch (reason) {
      showToast({ title: adminErrorMessage(reason), tone: "danger" });
    } finally {
      setSaving(false);
    }
  };

  return <div className="flex flex-col gap-5">
    <p className="rounded-xl border border-[var(--admin-line)] bg-[var(--admin-soft)] px-4 py-3 text-xs leading-6 text-[var(--admin-muted)]">
      {t("admin.policy.newBookings")}
    </p>
    <Section title={t("admin.settings.cancellationSection")}>
      <div className="grid gap-4 md:grid-cols-3">
        <AdminTextInput
          label={t("admin.policy.cancellationFreeHours")}
          type="number"
          min={0}
          value={value.cancellationFreeHours}
          onChange={(next) => patch({ cancellationFreeHours: Number(next) })}
          error={errors.cancellationFreeHours}
          dir="ltr"
        />
        <AdminPercentInput label={t("admin.policy.depositRefundPercent")} value={value.depositRefundPercent} onChange={(next) => patch({ depositRefundPercent: next })} />
        <AdminPercentInput label={t("admin.policy.noShowRefundPercent")} value={value.noShowRefundPercent} onChange={(next) => patch({ noShowRefundPercent: next })} />
      </div>
    </Section>
    <Section title={t("admin.policy.depositLimits")}>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <AdminPercentInput label={t("admin.policy.percentMin")} value={value.depositMinPercent} onChange={(next) => patch({ depositMinPercent: next })} />
        <AdminPercentInput label={t("admin.policy.percentMax")} value={value.depositMaxPercent} onChange={(next) => patch({ depositMaxPercent: next })} />
        <AdminMoneyInput label={t("admin.policy.fixedMin")} value={value.depositMinFixed} onChange={(next) => patch({ depositMinFixed: next })} />
        <AdminMoneyInput label={t("admin.policy.fixedMax")} value={value.depositMaxFixed} onChange={(next) => patch({ depositMaxFixed: next })} />
      </div>
    </Section>
    <Section title={t("admin.settings.commissionSection")}>
      <div className="grid gap-4 md:grid-cols-2">
        <AdminPercentInput label={t("admin.policy.commissionDefault")} value={value.commissionRateDefault} onChange={(next) => patch({ commissionRateDefault: next })} />
        <AdminTextInput
          label={t("admin.policy.paymentHoldMinutes")}
          type="number"
          min={0}
          max={1440}
          value={value.paymentHoldMinutes}
          onChange={(next) => patch({ paymentHoldMinutes: Number(next) })}
          error={errors.paymentHoldMinutes}
          dir="ltr"
        />
      </div>
    </Section>
    <Section title={t("admin.settings.businessSection")}>
      <AdminSwitch
        label={t("admin.policy.businessDocumentRequired")}
        checked={value.businessDocumentRequired}
        onChange={(next) => patch({ businessDocumentRequired: next })}
      />
    </Section>
    <div>
      <AdminButton onClick={() => void save()} disabled={saving}>
        <IconDeviceFloppy className="icon-sm" />
        {saving ? t("common.loading") : t("admin.settings.save")}
      </AdminButton>
    </div>
  </div>;
}

/** Platform settings: cancellation, deposit limits, commission, payment hold, document requirement. */
export function AdminSettings() {
  const resource = useAdminData("admin-settings", () => adminService.getPolicy());
  return <div className="flex flex-col gap-5">
    <AdminPageHeader
      breadcrumb={[t("admin.policy.title")]}
      title={t("admin.policy.title")}
      description={t("admin.policy.description")}
    />
    <AdminState resource={resource}>
      {(policy, reload) => <PolicyForm key={JSON.stringify(policy)} policy={policy} onSaved={reload} />}
    </AdminState>
  </div>;
}

export { AdminSettings as AdminPolicy };
