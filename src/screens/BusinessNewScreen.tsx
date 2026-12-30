import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { useBackOrHome } from "@/lib/useBackOrHome";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Input } from "@/components/base/Input";
import { PageHeader } from "@/components/base/PageHeader";
import { Select } from "@/components/base/Select";
import { BusinessAboutField } from "@/components/management/BusinessAboutField";
import { BusinessLocationEditor, type BusinessLocationValue } from "@/components/management/BusinessLocationEditor";
import { BusinessMediaInputs, type BusinessDocumentDraft } from "@/components/management/BusinessMediaInputs";
import { BusinessModeSelect } from "@/components/profile/BusinessModeSelect";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { businessManagementService, discoveryService, locationService } from "@/services";
import type { BusinessMode, Category } from "@/types/models";

/** Real owner-created business flow; no seeded business is assigned during onboarding. */
export function BusinessNewScreen() {
  const navigate = useNavigate();
  const goBack = useBackOrHome();
  const { session, replace } = useSession();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [address, setAddress] = useState("");
  const [about, setAbout] = useState("");
  const [phone, setPhone] = useState(session.phone ?? "");
  const [mode, setMode] = useState<BusinessMode>(session.businessMode ?? "booking");
  const [logoUrl, setLogoUrl] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [coverUrl, setCoverUrl] = useState("");
  const [documents, setDocuments] = useState<BusinessDocumentDraft[]>([]);
  const [location, setLocation] = useState<BusinessLocationValue>({
    provinceId: session.cityId === "shiraz" ? "province-shiraz" : session.cityId === "isfahan" ? "province-isfahan" : "province-tehran",
    cityId: session.cityId || "tehran",
    neighborhoodId: session.neighborhoodId ?? (session.cityId === "tehran" ? "tehran-central" : ""),
    mapPin: "",
    addressText: "",
    lat: session.lat ?? 35.7001,
    lng: session.lng ?? 51.4001,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void Promise.resolve(discoveryService.search({ cityId: session.cityId || "tehran", limit: 1 })).then((result) => {
      if (active) setCategories(result.categories.filter((item) => item.id !== "all"));
    }).catch(() => { if (active) setCategories([]); });
    return () => { active = false; };
  }, [session.cityId]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!name.trim() || !category.trim() || !address.trim() || !phone.trim()
      || !location.provinceId || !location.cityId
      || !location.mapPin.trim() || location.lat == null || location.lng == null) {
      setError(t("frontend.business.invalidLocation"));
      return;
    }
    setSaving(true);
    try {
      const neighborhoods = await Promise.resolve(locationService.listNeighborhoods(location.cityId));
      if (neighborhoods.length > 0 && !location.neighborhoodId) {
        setError(t("frontend.business.invalidLocation"));
        setSaving(false);
        return;
      }
      const business = await businessManagementService.createBusiness({
        name,
        category,
        address,
        about,
        phone,
        provinceId: location.provinceId,
        cityId: location.cityId,
        ...(location.neighborhoodId ? { neighborhoodId: location.neighborhoodId } : {}),
        mapPin: location.mapPin,
        addressText: address,
        lat: location.lat,
        lng: location.lng,
        mode,
        ...(logoUrl ? { logoUrl } : {}),
        ...(images.length ? { gallery: { coverUrl: coverUrl && images.includes(coverUrl) ? coverUrl : images[0] ?? "", images } } : {}),
        documents,
      });
      replace({ ...session, role: "business", businessId: business.id, businessMode: business.mode ?? mode });
      navigate(`/business/${encodeURIComponent(business.id)}/manage/settings`, { replace: true });
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      setError(t(code === "business:invalid_location" ? "frontend.business.invalidLocation"
        : code === "business:invalid_phone" ? "frontend.business.invalidPhone"
          : code === "business:document_required" ? "frontend.business.documentRequired"
            : code === "business:already_exists" ? "frontend.business.alreadyExists" : "manage.panel.error"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="flex flex-col gap-4">
      <PageHeader title={t("frontend.business.newTitle")} onBack={goBack} />
      <p className="text-small text-text-muted">{t("frontend.business.newDescription")}</p>
      <form id="business-new-form" className="flex flex-col gap-4" onSubmit={submit}>
        <Card className="flex flex-col gap-3 p-4">
          <Input label={t("manage.panel.name")} value={name} onChange={(event) => setName(event.target.value)} required />
          <Select label={t("manage.panel.category")} value={category || null} options={categories.map((item) => ({ value: item.name, label: item.name }))} onChange={setCategory} />
          <Input label={t("manage.panel.address")} value={address} onChange={(event) => setAddress(event.target.value)} required />
          <BusinessAboutField value={about} onChange={setAbout} />
          <Input label={t("manage.panel.phone")} value={phone} onChange={(event) => setPhone(event.target.value)} dir="ltr" required />
          <BusinessModeSelect value={mode} onChange={setMode} />
        </Card>

        <BusinessMediaInputs
          logoUrl={logoUrl}
          onLogoUrlChange={setLogoUrl}
          images={images}
          onImagesChange={(next) => { setImages(next); if (!next.includes(coverUrl)) setCoverUrl(next[0] ?? ""); }}
          coverUrl={coverUrl}
          onCoverUrlChange={setCoverUrl}
          documents={documents}
          onDocumentsChange={setDocuments}
          onError={setError}
        />

        <BusinessLocationEditor value={location} onChange={setLocation} />
        {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
      </form>
      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-app border-t border-border bg-glass shadow-float backdrop-blur-glass">
        <div className="p-4 pb-safe">
          <Button type="submit" form="business-new-form" block disabled={saving}>{saving ? t("common.loading") : t("frontend.business.create")}</Button>
        </div>
      </div>
    </section>
  );
}
