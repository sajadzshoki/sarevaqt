import { useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Input } from "@/components/base/Input";
import { BusinessLocationEditor, type BusinessLocationValue } from "@/components/management/BusinessLocationEditor";
import { BusinessMediaInputs, type BusinessDocumentDraft } from "@/components/management/BusinessMediaInputs";
import { ManagementPanel } from "@/components/management/ManagementPanel";
import { BusinessModeSettings } from "@/components/profile/BusinessModeSettings";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { businessManagementService } from "@/services";
import type { BusinessDetail } from "@/types/models";

function SettingsForm({ business, onSaved }: { business: BusinessDetail; onSaved: (detail: BusinessDetail) => void }) {
  const { session } = useSession();
  const navigate = useNavigate();
  const isAdmin = session.role === "admin";
  const bookingMode = (business.mode ?? "booking") === "booking";
  const businessCity = business.cityId ?? session.cityId;
  const [name, setName] = useState(business.name);
  const [category, setCategory] = useState(business.category);
  const [address, setAddress] = useState(business.address);
  const [phone, setPhone] = useState(business.phone ?? "");
  const [logoUrl, setLogoUrl] = useState(business.logoUrl ?? "");
  const [location, setLocation] = useState<BusinessLocationValue>({
    provinceId: business.provinceId ?? (businessCity === "shiraz" ? "province-shiraz" : businessCity === "isfahan" ? "province-isfahan" : "province-tehran"),
    cityId: businessCity,
    neighborhoodId: business.neighborhoodId ?? (businessCity === "tehran" ? "tehran-central" : ""),
    mapPin: business.mapPin ?? business.addressText ?? business.address,
    addressText: business.addressText ?? business.address,
    lat: business.lat ?? null,
    lng: business.lng ?? null,
  });
  const [horizon, setHorizon] = useState(String(business.bookingHorizonDays ?? 30));
  const [commission, setCommission] = useState(String(business.commissionRate ?? 0));
  const [images, setImages] = useState<string[]>(() => {
    const existing = business.gallery.images?.length ? business.gallery.images : business.gallery.coverUrl ? [business.gallery.coverUrl] : [];
    return existing;
  });
  const [documents, setDocuments] = useState<BusinessDocumentDraft[]>(() => (business.documents ?? []).map((document) => ({
    id: document.id,
    kind: document.kind,
    name: document.name,
    dataUrl: document.dataUrl,
  })));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const save = async (resubmit = false) => {
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const detail = await businessManagementService.updateBusiness(business.id, {
        name,
        category,
        address,
        phone,
        provinceId: location.provinceId,
        cityId: location.cityId,
        neighborhoodId: location.neighborhoodId,
        mapPin: location.mapPin,
        addressText: address,
        logoUrl: logoUrl || null,
        lat: location.lat,
        lng: location.lng,
        ...(images.length ? { gallery: { coverUrl: images[0] ?? "", images } } : {}),
        documents: documents.map(({ kind, name, dataUrl, id }) => ({ ...(id ? { id } : {}), kind, name, dataUrl })),
        ...(resubmit ? { resubmit: true } : {}),
        ...(bookingMode ? { bookingHorizonDays: Number(horizon) } : {}),
        ...(bookingMode && isAdmin ? { commissionRate: Number(commission) } : {}),
      });
      onSaved(detail);
      if (resubmit) navigate("/business");
      else setSaved(true);
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      setError(t(code === "business:invalid_location" ? "frontend.business.invalidLocation"
        : code === "business:invalid_phone" ? "frontend.business.invalidPhone" : "manage.panel.error"));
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
      </Card>
      <BusinessLocationEditor value={location} onChange={setLocation} />
      <BusinessMediaInputs
        logoUrl={logoUrl}
        onLogoUrlChange={setLogoUrl}
        images={images}
        onImagesChange={setImages}
        documents={documents}
        onDocumentsChange={setDocuments}
        onError={setError}
      />
      {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
      {saved ? <p role="status" className="text-small text-success">{t("manage.panel.saved")}</p> : null}
      {business.status === "rejected" && business.rejectionReason ? (
        <p role="alert" className="rounded-md bg-danger-bg p-3 text-small text-danger">
          {t("frontend.business.rejectionReason")}: {business.rejectionReason}
        </p>
      ) : null}
      <Button onClick={() => void save()} disabled={saving}>{saving ? t("common.loading") : t("common.save")}</Button>
      {business.status === "rejected" ? (
        <Button variant="soft" onClick={() => void save(true)} disabled={saving}>{t("frontend.business.editResubmit")}</Button>
      ) : null}
      {business.status !== "rejected" ? (
        <>
          <BusinessModeSettings businessId={business.id} />
          <Button variant="soft" onClick={() => navigate(`/business/${encodeURIComponent(business.id)}/manage/packages`)}>
            {t("manage.panel.packagesTitle")}
          </Button>
        </>
      ) : null}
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
