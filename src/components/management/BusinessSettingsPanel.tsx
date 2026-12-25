import { useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Input } from "@/components/base/Input";
import { BusinessModeSettings } from "@/components/profile/BusinessModeSettings";
import { ManagementPanel } from "@/components/management/ManagementPanel";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { businessManagementService } from "@/services";
import type { BusinessDetail } from "@/types/models";

function SettingsForm({ business, onSaved }: { business: BusinessDetail; onSaved: (detail: BusinessDetail) => void }) {
  const { session } = useSession();
  const navigate = useNavigate();
  const isAdmin = session.role === "admin";
  const bookingMode = (business.mode ?? "booking") === "booking";
  const [name, setName] = useState(business.name);
  const [category, setCategory] = useState(business.category);
  const [address, setAddress] = useState(business.address);
  const [phone, setPhone] = useState(business.phone ?? "");
  const [horizon, setHorizon] = useState(String(business.bookingHorizonDays ?? 30));
  const [commission, setCommission] = useState(String(business.commissionRate ?? 0));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const detail = await businessManagementService.updateBusiness(business.id, {
        name,
        category,
        address,
        phone,
        ...(bookingMode ? { bookingHorizonDays: Number(horizon) } : {}),
        ...(bookingMode && isAdmin ? { commissionRate: Number(commission) } : {}),
      });
      onSaved(detail);
      setSaved(true);
    } catch {
      setError(t("manage.panel.error"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-3 p-4">
        <Input label={t("manage.panel.name")} value={name} onChange={(event) => setName(event.target.value)} />
        <Input label={t("manage.panel.category")} value={category} onChange={(event) => setCategory(event.target.value)} />
        <Input label={t("manage.panel.address")} value={address} onChange={(event) => setAddress(event.target.value)} />
        <Input label={t("manage.panel.phone")} value={phone} onChange={(event) => setPhone(event.target.value)} dir="ltr" />
        {bookingMode ? (
          <div className={isAdmin ? "grid grid-cols-2 gap-3" : "grid grid-cols-1 gap-3"}>
            <Input
              label={t("manage.panel.horizon")}
              type="number"
              min={1}
              max={365}
              value={horizon}
              onChange={(event) => setHorizon(event.target.value)}
              helperText={t("manage.panel.horizonHint")}
            />
            {isAdmin ? (
              <Input
                label={t("manage.panel.commissionRate")}
                type="number"
                min={0}
                max={100}
                value={commission}
                onChange={(event) => setCommission(event.target.value)}
              />
            ) : null}
          </div>
        ) : null}
        {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
        {saved ? <p role="status" className="text-small text-success">{t("manage.panel.saved")}</p> : null}
        <Button onClick={save} disabled={saving}>{saving ? t("common.loading") : t("common.save")}</Button>
      </Card>
      <BusinessModeSettings businessId={business.id} />
      <Button variant="soft" onClick={() => navigate(`/business/${encodeURIComponent(business.id)}/manage/packages`)}>
        {t("manage.panel.packagesTitle")}
      </Button>
    </div>
  );
}

export function BusinessSettingsPanel({ businessId, onBack }: { businessId: string; onBack: () => void }) {
  const { session } = useSession();
  if (session.role !== "business" && session.role !== "admin") {
    return <p role="alert" className="text-small text-danger">{t("manage.panel.forbidden")}</p>;
  }
  return (
    <ManagementPanel businessId={businessId} title={t("manage.panel.settingsTitle")} description={t("manage.panel.settingsDescription")} onBack={onBack}>
      {(business, onSaved) => <SettingsForm business={business} onSaved={onSaved} />}
    </ManagementPanel>
  );
}
