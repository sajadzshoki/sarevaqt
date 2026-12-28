import { IconDeviceFloppy } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/base/Button";
import { PromoBanner } from "@/components/base/PromoBanner";
import {
  AdminButton,
  AdminPageHeader,
  AdminPanel,
  useAdminToast,
} from "@/components/admin/AdminPrimitives";
import {
  AdminImageUpload,
  AdminPercentInput,
  AdminSwitch,
  AdminTextInput,
} from "@/components/admin/AdminFormDrawer";
import { AdminState } from "@/components/admin/AdminState";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { formatPercent } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { adminService } from "@/services";
import type { HomeBanner } from "@/services/types";
import { adminErrorMessage } from "./adminErrors";

function BannerForm({ banner, onSaved }: { banner: HomeBanner; onSaved: () => void }) {
  const { showToast } = useAdminToast();
  const [value, setValue] = useState<HomeBanner>(banner);
  const [saving, setSaving] = useState(false);
  const patch = (next: Partial<HomeBanner>) => setValue((current) => ({ ...current, ...next }));

  const save = async () => {
    if (!value.subtitle.trim() || !value.imageUrl.trim()
      || !Number.isInteger(value.discountPercent) || value.discountPercent < 0 || value.discountPercent > 100) {
      showToast({ title: t("admin.errors.invalid_banner"), tone: "danger" });
      return;
    }
    setSaving(true);
    try {
      await adminService.saveHomeBanner(value);
      showToast({ title: t("admin.banner.savedToast"), tone: "success" });
      onSaved();
    } catch (reason) {
      showToast({ title: adminErrorMessage(reason), tone: "danger" });
    } finally {
      setSaving(false);
    }
  };

  return <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
    <AdminPanel className="flex flex-col gap-4 p-5">
      <AdminPercentInput
        label={t("admin.banner.discountPercent")}
        value={value.discountPercent}
        onChange={(discountPercent) => patch({ discountPercent })}
      />
      <AdminTextInput
        label={t("admin.banner.subtitle")}
        value={value.subtitle}
        onChange={(subtitle) => patch({ subtitle })}
        required
      />
      <AdminImageUpload label={t("admin.banner.image")} value={value.imageUrl} onChange={(imageUrl) => patch({ imageUrl })} />
      <AdminSwitch label={t("admin.banner.active")} checked={value.active} onChange={(active) => patch({ active })} />
      <div>
        <AdminButton onClick={() => void save()} disabled={saving}>
          <IconDeviceFloppy className="icon-sm" />
          {saving ? t("common.loading") : t("admin.common.save")}
        </AdminButton>
      </div>
    </AdminPanel>
    <div className="flex flex-col gap-3">
      <h2 className="text-xs font-extrabold text-[var(--admin-muted)]">{t("admin.banner.preview")}</h2>
      {value.active ? <PromoBanner
        layout="stack"
        accentTitle
        title={t("home.promo.title", { percent: formatPercent(value.discountPercent) })}
        subtitle={value.subtitle}
        imageUrl={mediaUrl(value.imageUrl)}
        action={<Button variant="accent" size="sm" disabled>{t("home.promo.action")}</Button>}
      /> : <p className="rounded-xl border border-dashed border-[var(--admin-line)] p-8 text-center text-xs leading-6 text-[var(--admin-muted)]">
        {t("admin.banner.description")}
      </p>}
    </div>
  </div>;
}

export function AdminHomeBanner() {
  const resource = useAdminData("admin-home-banner", () => adminService.getHomeBanner());
  return <div className="flex flex-col gap-5">
    <AdminPageHeader
      breadcrumb={[t("admin.banner.title")]}
      title={t("admin.banner.title")}
      description={t("admin.banner.description")}
    />
    <AdminState resource={resource}>
      {(banner, reload) => <BannerForm key={JSON.stringify(banner)} banner={banner} onSaved={reload} />}
    </AdminState>
  </div>;
}
