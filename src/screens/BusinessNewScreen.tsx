import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Input } from "@/components/base/Input";
import { PageHeader } from "@/components/base/PageHeader";
import { BusinessLocationEditor, type BusinessLocationValue } from "@/components/management/BusinessLocationEditor";
import { BusinessModeSelect } from "@/components/profile/BusinessModeSelect";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { businessManagementService } from "@/services";
import type { BusinessMode } from "@/types/models";

/** Real owner-created business flow; no seeded business is assigned during onboarding. */
export function BusinessNewScreen() {
  const navigate = useNavigate();
  const { session } = useSession();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState(session.phone ?? "");
  const [mode, setMode] = useState<BusinessMode>(session.businessMode ?? "booking");
  const [location, setLocation] = useState<BusinessLocationValue>({
    provinceId: session.cityId === "shiraz" ? "province-shiraz" : session.cityId === "isfahan" ? "province-isfahan" : "province-tehran",
    cityId: session.cityId,
    neighborhoodId: session.neighborhoodId ?? (session.cityId === "tehran" ? "tehran-central" : ""),
    mapPin: "",
    addressText: "",
    lat: session.lat ?? 35.7001,
    lng: session.lng ?? 51.4001,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!name.trim() || !category.trim() || !address.trim() || !phone.trim()
      || !location.provinceId || !location.cityId || !location.neighborhoodId
      || !location.mapPin.trim() || location.lat == null || location.lng == null) {
      setError(t("frontend.business.invalidLocation"));
      return;
    }
    setSaving(true);
    try {
      const business = await businessManagementService.createBusiness({
        name,
        category,
        address,
        phone,
        provinceId: location.provinceId,
        cityId: location.cityId,
        neighborhoodId: location.neighborhoodId,
        mapPin: location.mapPin,
        addressText: address,
        lat: location.lat,
        lng: location.lng,
        mode,
      });
      navigate(`/business/${encodeURIComponent(business.id)}/manage/settings`, { replace: true });
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      setError(t(code === "business:invalid_location" ? "frontend.business.invalidLocation"
        : code === "business:invalid_phone" ? "frontend.business.invalidPhone" : "manage.panel.error"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="flex flex-col gap-4">
      <PageHeader title={t("frontend.business.newTitle")} onBack={() => navigate("/")} />
      <p className="text-small text-text-muted">{t("frontend.business.newDescription")}</p>
      <form className="flex flex-col gap-4" onSubmit={submit}>
        <Card className="flex flex-col gap-3 p-4">
          <Input label={t("manage.panel.name")} value={name} onChange={(event) => setName(event.target.value)} required />
          <Input label={t("manage.panel.category")} value={category} onChange={(event) => setCategory(event.target.value)} required />
          <Input label={t("manage.panel.address")} value={address} onChange={(event) => setAddress(event.target.value)} required />
          <Input label={t("manage.panel.phone")} value={phone} onChange={(event) => setPhone(event.target.value)} dir="ltr" required />
          <BusinessModeSelect value={mode} onChange={setMode} />
        </Card>
        <BusinessLocationEditor value={location} onChange={setLocation} />
        {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
        <Button type="submit" block disabled={saving}>
          {saving ? t("common.loading") : t("frontend.business.create")}
        </Button>
      </form>
    </section>
  );
}
