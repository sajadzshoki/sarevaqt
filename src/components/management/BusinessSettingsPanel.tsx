import { useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Input } from "@/components/base/Input";
import { BusinessAboutField } from "@/components/management/BusinessAboutField";
import { BusinessLocationEditor, type BusinessLocationValue } from "@/components/management/BusinessLocationEditor";
import { BusinessMediaInputs, type BusinessDocumentDraft } from "@/components/management/BusinessMediaInputs";
import { ManagementPanel } from "@/components/management/ManagementPanel";
import { BusinessModeSettings } from "@/components/profile/BusinessModeSettings";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { businessManagementService } from "@/services";
import type { BusinessDetail } from "@/types/models";

interface SettingsDraft {
  name: string;
  category: string;
  address: string;
  about: string;
  phone: string;
  logoUrl: string;
  location: BusinessLocationValue;
  horizon: string;
  commission: string;
  images: string[];
  coverUrl: string;
  documents: BusinessDocumentDraft[];
}

const signature = (draft: SettingsDraft) => JSON.stringify(draft);

function SettingsForm({ business, onSaved }: { business: BusinessDetail; onSaved: (detail: BusinessDetail) => void }) {
  const { session } = useSession();
  const navigate = useNavigate();
  const isAdmin = session.role === "admin";
  const bookingMode = (business.mode ?? "booking") === "booking";
  const businessCity = business.cityId ?? session.cityId;
  const initialDraft: SettingsDraft = {
    name: business.name,
    category: business.categoryChange?.requestedCategory ?? business.category,
    address: business.address,
    about: business.about,
    phone: business.phone ?? "",
    logoUrl: business.logoUrl ?? "",
    location: {
      provinceId: business.provinceId ?? (businessCity === "shiraz" ? "province-shiraz" : businessCity === "isfahan" ? "province-isfahan" : "province-tehran"),
      cityId: businessCity,
      neighborhoodId: business.neighborhoodId ?? (businessCity === "tehran" ? "tehran-central" : ""),
      mapPin: business.mapPin ?? business.addressText ?? business.address,
      addressText: business.addressText ?? business.address,
      lat: business.lat ?? null,
      lng: business.lng ?? null,
    },
    horizon: String(business.bookingHorizonDays ?? 30),
    commission: String(business.commissionRate ?? 0),
    images: business.gallery.images?.length
      ? business.gallery.images
      : business.gallery.coverUrl ? [business.gallery.coverUrl] : [],
    coverUrl: business.gallery.coverUrl ?? "",
    documents: (business.documents ?? []).map((document) => ({
      id: document.id,
      kind: document.kind,
      name: document.name,
      dataUrl: document.dataUrl,
    })),
  };
  const [name, setName] = useState(initialDraft.name);
  const [category, setCategory] = useState(initialDraft.category);
  const [address, setAddress] = useState(initialDraft.address);
  const [about, setAbout] = useState(initialDraft.about);
  const [phone, setPhone] = useState(initialDraft.phone);
  const [logoUrl, setLogoUrl] = useState(initialDraft.logoUrl);
  const [location, setLocation] = useState<BusinessLocationValue>(initialDraft.location);
  const [horizon, setHorizon] = useState(initialDraft.horizon);
  const [commission, setCommission] = useState(initialDraft.commission);
  const [images, setImages] = useState<string[]>(initialDraft.images);
  const [coverUrl, setCoverUrl] = useState(initialDraft.coverUrl);
  const [documents, setDocuments] = useState<BusinessDocumentDraft[]>(initialDraft.documents);
  const [baseline, setBaseline] = useState(() => signature(initialDraft));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const draft: SettingsDraft = { name, category, address, about, phone, logoUrl, location, horizon, commission, images, coverUrl, documents };
  const currentSignature = signature(draft);
  const dirty = currentSignature !== baseline;

  const save = async (resubmit = false) => {
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const detail = await businessManagementService.updateBusiness(business.id, {
        name,
        category,
        address,
        about,
        phone,
        provinceId: location.provinceId,
        cityId: location.cityId,
        neighborhoodId: location.neighborhoodId,
        mapPin: location.mapPin,
        addressText: address,
        logoUrl: logoUrl || null,
        lat: location.lat,
        lng: location.lng,
        ...(images.length ? { gallery: { coverUrl: coverUrl && images.includes(coverUrl) ? coverUrl : images[0] ?? "", images } } : {}),
        documents: documents.map(({ kind, name: documentName, dataUrl, id }) => ({ ...(id ? { id } : {}), kind, name: documentName, dataUrl })),
        ...(resubmit ? { resubmit: true } : {}),
        ...(bookingMode ? { bookingHorizonDays: Number(horizon) } : {}),
        ...(bookingMode && isAdmin ? { commissionRate: Number(commission) } : {}),
      });
      onSaved(detail);
      setBaseline(currentSignature);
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
    <div className="flex flex-col gap-4 pb-24">
      <Card className="flex flex-col gap-3 p-4">
        <Input label={t("manage.panel.name")} value={name} onChange={(event) => { setName(event.target.value); setSaved(false); }} />
        <Input label={t("manage.panel.category")} value={category} onChange={(event) => { setCategory(event.target.value); setSaved(false); }} />
        {business.categoryChange?.status === "pending" ? (
          <p role="status" className="rounded-md bg-warning-bg p-3 text-small text-text">
            {t("manage.panel.categoryChangePending", { category: business.categoryChange.requestedCategory })}
          </p>
        ) : null}
        {business.categoryChange?.status === "rejected" ? (
          <p role="alert" className="rounded-md bg-danger-bg p-3 text-small text-danger">
            {t("manage.panel.categoryChangeRejected", {
              category: business.categoryChange.requestedCategory,
              reason: business.categoryChange.rejectionReason ?? "",
            })}
          </p>
        ) : null}
        <Input label={t("manage.panel.address")} value={address} onChange={(event) => { setAddress(event.target.value); setSaved(false); }} />
        <BusinessAboutField value={about} onChange={(next) => { setAbout(next); setSaved(false); }} />
        <Input label={t("manage.panel.phone")} value={phone} onChange={(event) => { setPhone(event.target.value); setSaved(false); }} dir="ltr" />
        {bookingMode ? (
          <div className={isAdmin ? "grid grid-cols-2 gap-3" : "grid grid-cols-1 gap-3"}>
            <Input
              label={t("manage.panel.horizon")}
              type="number"
              min={1}
              max={365}
              value={horizon}
              onChange={(event) => { setHorizon(event.target.value); setSaved(false); }}
              helperText={t("manage.panel.horizonHint")}
            />
            {isAdmin ? (
              <Input
                label={t("manage.panel.commissionRate")}
                type="number"
                min={0}
                max={100}
                value={commission}
                onChange={(event) => { setCommission(event.target.value); setSaved(false); }}
              />
            ) : null}
          </div>
        ) : null}
      </Card>
      <BusinessLocationEditor value={location} onChange={(next) => { setLocation(next); setSaved(false); }} />
      <BusinessMediaInputs
        logoUrl={logoUrl}
        onLogoUrlChange={(next) => { setLogoUrl(next); setSaved(false); }}
        images={images}
        onImagesChange={(next) => { setImages(next); if (!next.includes(coverUrl)) setCoverUrl(next[0] ?? ""); setSaved(false); }}
        coverUrl={coverUrl}
        onCoverUrlChange={(next) => { setCoverUrl(next); setSaved(false); }}
        documents={documents}
        onDocumentsChange={(next) => { setDocuments(next); setSaved(false); }}
        onError={setError}
      />
      {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
      {saved ? <p role="status" className="text-small text-success">{t("manage.panel.saved")}</p> : null}
      {business.status === "rejected" && business.rejectionReason ? (
        <p role="alert" className="rounded-md bg-danger-bg p-3 text-small text-danger">
          {t("frontend.business.rejectionReason")}: {business.rejectionReason}
        </p>
      ) : null}
      {business.status === "rejected" ? (
        <Button variant="soft" onClick={() => void save(true)} disabled={saving || !dirty}>{t("frontend.business.editResubmit")}</Button>
      ) : null}
      {business.status !== "rejected" ? (
        <>
          <BusinessModeSettings businessId={business.id} />
          <Button variant="soft" onClick={() => navigate(`/business/${encodeURIComponent(business.id)}/manage/packages`)}>
            {t("manage.panel.packagesTitle")}
          </Button>
        </>
      ) : null}
      {dirty || saving ? (
        <div data-save-bar className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-app border-t border-border bg-glass shadow-float backdrop-blur-glass">
          <div className="flex items-center gap-3 px-4 pb-safe pt-3">
            <p className="min-w-0 flex-1 text-small text-text-muted">{t(dirty ? "manage.panel.unsaved" : "manage.panel.settingsSaved")}</p>
            <Button onClick={() => void save()} disabled={!dirty || saving}>
              {saving ? t("common.loading") : t("manage.panel.saveChanges")}
            </Button>
          </div>
        </div>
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
      {(business, onSaved) => <SettingsForm key={business.id} business={business} onSaved={onSaved} />}
    </ManagementPanel>
  );
}
