import { IconDeviceFloppy } from "@tabler/icons-react";
import { useEffect, useState, type ReactNode } from "react";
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
import type { FoundingOverview, PlatformPolicy } from "@/types/models";
import { adminErrorMessage } from "./adminErrors";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <AdminPanel className="flex flex-col gap-4 p-5">
    <h2 className="text-sm font-extrabold">{title}</h2>
    {children}
  </AdminPanel>;
}

/** Per-category founding usage (D144); saved settings drive the numbers. */
function FoundingStats() {
  const [overview, setOverview] = useState<FoundingOverview | null>(null);
  useEffect(() => {
    let active = true;
    Promise.resolve(adminService.getFoundingStats())
      .then((value) => { if (active) setOverview(value); })
      .catch(() => { if (active) setOverview(null); });
    return () => { active = false; };
  }, []);
  if (!overview || overview.categories.length === 0) return null;
  return <div className="grid gap-2 md:grid-cols-2">
    {overview.categories.map((row) => (
      <div key={row.category} className="flex items-center justify-between gap-3 rounded-xl border border-admin-line bg-admin-soft px-4 py-3 text-xs">
        <span className="font-bold">{row.category}</span>
        <span className="text-admin-muted">
          {t("admin.policy.foundingUsed")}: {row.used} · {t("admin.policy.foundingRemaining")}: {row.remaining}
        </span>
      </div>
    ))}
  </div>;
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
    if (value.referralDiscountPercent !== undefined
      && (!Number.isFinite(value.referralDiscountPercent) || value.referralDiscountPercent < 0 || value.referralDiscountPercent > 100)) {
      nextErrors.referralDiscountPercent = t("admin.policy.title");
    }
    if (!Number.isInteger(value.referralRequiredInvites ?? 2) || (value.referralRequiredInvites ?? 2) < 1 || (value.referralRequiredInvites ?? 2) > 100) {
      nextErrors.referralRequiredInvites = t("admin.policy.title");
    }
    if (!Number.isInteger(value.referralMaxCouponsPerUser ?? 1) || (value.referralMaxCouponsPerUser ?? 1) < 0 || (value.referralMaxCouponsPerUser ?? 1) > 100) {
      nextErrors.referralMaxCouponsPerUser = t("admin.policy.title");
    }
    if (value.referralMaxDiscountAmount != null
      && (!Number.isInteger(value.referralMaxDiscountAmount) || value.referralMaxDiscountAmount < 0)) {
      nextErrors.referralMaxDiscountAmount = t("admin.policy.title");
    }
    if (!Number.isInteger(value.foundingLimitPerCategory ?? 100) || (value.foundingLimitPerCategory ?? 100) < 1 || (value.foundingLimitPerCategory ?? 100) > 10000) {
      nextErrors.foundingLimitPerCategory = t("admin.policy.title");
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
    <p className="rounded-xl border border-admin-line bg-admin-soft px-4 py-3 text-xs leading-6 text-admin-muted">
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
    <Section title={t("admin.policy.referralSection")}>
      <div className="grid gap-4 md:grid-cols-2">
        <AdminSwitch
          label={t("admin.policy.referralEnabled")}
          checked={value.referralRewardsEnabled ?? true}
          onChange={(next) => patch({ referralRewardsEnabled: next })}
        />
        <AdminSwitch
          label={t("admin.policy.referralLimitToCommission")}
          checked={value.referralLimitToCommission ?? false}
          onChange={(next) => patch({ referralLimitToCommission: next })}
        />
        <AdminPercentInput
          label={t("admin.policy.referralDiscountPercent")}
          value={value.referralDiscountPercent ?? 20}
          onChange={(next) => patch({ referralDiscountPercent: next })}
          error={errors.referralDiscountPercent}
        />
        <AdminMoneyInput
          label={t("admin.policy.referralMaxDiscount")}
          hint={t("admin.policy.referralMaxDiscountHint")}
          value={value.referralMaxDiscountAmount ?? 0}
          onChange={(next) => patch({ referralMaxDiscountAmount: next > 0 ? next : null })}
          error={errors.referralMaxDiscountAmount}
        />
        <AdminTextInput
          label={t("admin.policy.referralRequiredInvites")}
          type="number"
          min={1}
          max={100}
          value={value.referralRequiredInvites ?? 2}
          onChange={(next) => patch({ referralRequiredInvites: Number(next) })}
          error={errors.referralRequiredInvites}
          dir="ltr"
        />
        <AdminTextInput
          label={t("admin.policy.referralMaxCoupons")}
          type="number"
          min={0}
          max={100}
          value={value.referralMaxCouponsPerUser ?? 1}
          onChange={(next) => patch({ referralMaxCouponsPerUser: Number(next) })}
          error={errors.referralMaxCouponsPerUser}
          dir="ltr"
        />
      </div>
    </Section>
    <Section title={t("admin.policy.foundingSection")}>
      <div className="grid gap-4 md:grid-cols-2">
        <AdminSwitch
          label={t("admin.policy.foundingEnabled")}
          checked={value.foundingEnabled ?? true}
          onChange={(next) => patch({ foundingEnabled: next })}
        />
        <AdminTextInput
          label={t("admin.policy.foundingLimit")}
          type="number"
          min={1}
          max={10000}
          value={value.foundingLimitPerCategory ?? 100}
          onChange={(next) => patch({ foundingLimitPerCategory: Number(next) })}
          error={errors.foundingLimitPerCategory}
          hint={t("admin.policy.foundingHint")}
          dir="ltr"
        />
      </div>
      <FoundingStats />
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
