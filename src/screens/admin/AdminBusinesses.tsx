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
import type { AdminLocationData } from "@/services/types";
import type { BusinessDetail, BusinessStatus, CancellationPolicy, PlatformPolicy } from "@/types/models";

function defaultProvince(cityId: string): string {
  if (cityId === "shiraz") return "province-shiraz";
  if (cityId === "isfahan") return "province-isfahan";
  return "province-tehran";
}

function defaultNeighborhood(cityId: string): string {
  if (cityId === "shiraz") return "shiraz-central";
  if (cityId === "isfahan") return "isfahan-central";
  return "tehran-central";
}

function BusinessRow({
  business,
  platformPolicy,
  locations,
  onSaved,
}: {
  business: BusinessDetail;
  platformPolicy: PlatformPolicy;
  locations: AdminLocationData;
  onSaved: () => void;
}) {
  const businessCity = business.cityId ?? "tehran";
  const [name, setName] = useState(business.name);
  const [category, setCategory] = useState(business.category);
  const [status, setStatus] = useState<BusinessStatus>(business.status ?? "active");
  const [override, setOverride] = useState(business.commissionRateOverride?.toString() ?? "");
  const [inheritPolicy, setInheritPolicy] = useState(business.cancellationPolicy == null);
  const [cancellationPolicy, setCancellationPolicy] = useState<CancellationPolicy>(() => ({
    ...cancellationPolicyForBusiness(business, platformPolicy),
  }));
  const [address, setAddress] = useState(business.address);
  const [phone, setPhone] = useState(business.phone ?? "");
  const [about, setAbout] = useState(business.about);
  const [provinceId, setProvinceId] = useState(business.provinceId ?? defaultProvince(businessCity));
  const [cityId, setCityId] = useState(businessCity);
  const [neighborhoodId, setNeighborhoodId] = useState(business.neighborhoodId ?? defaultNeighborhood(businessCity));
  const [mapPin, setMapPin] = useState(business.mapPin ?? business.addressText ?? business.address);
  const [lat, setLat] = useState(business.lat?.toString() ?? "");
  const [lng, setLng] = useState(business.lng?.toString() ?? "");
  const [horizon, setHorizon] = useState(String(business.bookingHorizonDays ?? 30));
  const [locationDirty, setLocationDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  const patchPolicy = (key: keyof CancellationPolicy, next: string) => {
    setCancellationPolicy((current) => ({ ...current, [key]: Number(next) }));
  };
  const patchLocation = (patch: () => void) => {
    patch();
    setLocationDirty(true);
  };
  const completeLocation = Boolean(provinceId && cityId && neighborhoodId && mapPin.trim() && lat.trim() && lng.trim());
  const save = async () => {
    setSaving(true);
    setMessage("");
    setError(false);
    try {
      await adminService.updateBusiness(business.id, {
        name,
        category,
        address,
        phone,
        about,
        status,
        ...(completeLocation || locationDirty ? {
          provinceId,
          cityId,
          neighborhoodId,
          mapPin,
          addressText: address,
          lat: lat.trim() ? Number(lat) : null,
          lng: lng.trim() ? Number(lng) : null,
        } : {}),
        ...((business.mode ?? "booking") === "booking" ? { bookingHorizonDays: Number(horizon) } : {}),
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
          <input type="checkbox" checked={inheritPolicy} onChange={(event) => setInheritPolicy(event.target.checked)} />
          {t("admin.businesses.usePlatformPolicy")}
        </label>
      </AdminCell>
      <AdminCell>
        <details className="min-w-80">
          <summary className="cursor-pointer text-small font-bold text-primary">{t("admin.businesses.editLocation")}</summary>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <Input label={t("admin.businesses.address")} value={address} onChange={(event) => setAddress(event.target.value)} />
            <Input label={t("admin.businesses.phone")} value={phone} onChange={(event) => setPhone(event.target.value)} dir="ltr" />
            <Input label={t("admin.businesses.about")} value={about} onChange={(event) => setAbout(event.target.value)} />
            <Input label={t("admin.businesses.horizon")} type="number" min={1} max={365} value={horizon} onChange={(event) => setHorizon(event.target.value)} />
            <label className="flex flex-col gap-1 text-small text-text-muted">
              {t("frontend.business.province")}
              <select aria-label={t("frontend.business.province")} className="ui-field" value={provinceId} onChange={(event) => patchLocation(() => {
                setProvinceId(event.target.value);
                const city = locations.cities.find((item) => item.provinceId === event.target.value && item.active !== false);
                setCityId(city?.id ?? "");
                setNeighborhoodId("");
              })}>
                {locations.provinces.filter((item) => item.active !== false).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-small text-text-muted">
              {t("frontend.business.city")}
              <select aria-label={t("frontend.business.city")} className="ui-field" value={cityId} onChange={(event) => patchLocation(() => {
                setCityId(event.target.value);
                setNeighborhoodId("");
              })}>
                {locations.cities.filter((item) => item.provinceId === provinceId && item.active !== false).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-small text-text-muted">
              {t("frontend.business.neighborhood")}
              <select aria-label={t("frontend.business.neighborhood")} className="ui-field" value={neighborhoodId} onChange={(event) => patchLocation(() => setNeighborhoodId(event.target.value))}>
                {locations.neighborhoods.filter((item) => item.cityId === cityId && item.active !== false).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <Input label={t("admin.businesses.mapPin")} value={mapPin} onChange={(event) => patchLocation(() => setMapPin(event.target.value))} />
            <Input label={t("admin.businesses.latitude")} type="number" step="any" value={lat} onChange={(event) => patchLocation(() => setLat(event.target.value))} dir="ltr" />
            <Input label={t("admin.businesses.longitude")} type="number" step="any" value={lng} onChange={(event) => patchLocation(() => setLng(event.target.value))} dir="ltr" />
          </div>
        </details>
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
    adminService.getLocations(),
  ]));
  return (
    <AdminSection title={t("admin.businesses.title")} description={t("admin.businesses.description")}>
      <AdminState resource={resource} isEmpty={([businesses]) => businesses.length === 0}>
        {([businesses, platformPolicy, locations], reload) => (
          <AdminTable headers={[
            t("admin.common.name"),
            t("admin.businesses.category"),
            t("admin.common.status"),
            t("admin.common.override"),
            t("admin.businesses.cancellation"),
            t("admin.businesses.location"),
            t("admin.common.actions"),
          ]}>
            {businesses.map((business) => (
              <BusinessRow key={business.id} business={business} platformPolicy={platformPolicy} locations={locations} onSaved={reload} />
            ))}
          </AdminTable>
        )}
      </AdminState>
    </AdminSection>
  );
}
