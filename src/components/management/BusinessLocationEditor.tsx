import { IconCrosshair, IconMapPin } from "@tabler/icons-react";
import { useState, type MouseEvent } from "react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Input } from "@/components/base/Input";
import { Select } from "@/components/base/Select";
import { useLocations } from "@/composables/useLocations";
import { t } from "@/i18n";

export interface BusinessLocationValue {
  provinceId: string;
  cityId: string;
  neighborhoodId: string;
  mapPin: string;
  addressText?: string;
  lat: number | null;
  lng: number | null;
}

interface BusinessLocationEditorProps {
  value: BusinessLocationValue;
  onChange: (value: BusinessLocationValue) => void;
}

const DEFAULT_LAT = 35.7001;
const DEFAULT_LNG = 51.4001;
const MAP_SPAN = 0.04;

/** Local, provider-free location and pin editor used by owner/admin business forms. */
export function BusinessLocationEditor({ value, onChange }: BusinessLocationEditorProps) {
  const { provinces, cities, neighborhoods, loading, error, reload } = useLocations(value.cityId);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const visibleCities = cities.filter((city) => !value.provinceId || city.provinceId === value.provinceId);
  const lat = value.lat ?? DEFAULT_LAT;
  const lng = value.lng ?? DEFAULT_LNG;
  const pinLeft = Math.max(4, Math.min(96, 50 + ((lng - DEFAULT_LNG) / MAP_SPAN) * 100));
  const pinTop = Math.max(4, Math.min(96, 50 - ((lat - DEFAULT_LAT) / MAP_SPAN) * 100));

  const patch = (next: Partial<BusinessLocationValue>) => onChange({ ...value, ...next });
  const chooseProvince = (provinceId: string) => {
    const city = cities.find((item) => item.provinceId === provinceId && item.active !== false);
    patch({
      provinceId,
      cityId: city?.id ?? "",
      neighborhoodId: "",
    });
  };
  const chooseCity = (cityId: string) => {
    const neighborhood = neighborhoods.find((item) => item.cityId === cityId && item.active !== false);
    patch({ cityId, neighborhoodId: neighborhood?.id ?? "" });
  };
  const chooseMap = (event: MouseEvent<HTMLButtonElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
    const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
    patch({
      lat: Number((lat + (0.5 - y) * MAP_SPAN).toFixed(6)),
      lng: Number((lng + (x - 0.5) * MAP_SPAN).toFixed(6)),
    });
  };
  const useCurrentLocation = () => {
    setLocationError("");
    if (!navigator.geolocation) {
      setLocationError(t("frontend.business.locationDenied"));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        patch({
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6)),
        });
        setLocating(false);
      },
      () => {
        setLocationError(t("frontend.business.locationDenied"));
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-3 p-4">
        <div>
          <h2 className="text-section text-text">{t("frontend.business.locationTitle")}</h2>
          <p className="mt-1 text-small text-text-muted">{t("frontend.business.locationHint")}</p>
        </div>
        {loading ? <p role="status" className="text-small text-text-muted">{t("common.loading")}</p> : null}
        {error ? (
          <div className="flex flex-col gap-2">
            <p role="alert" className="text-small text-danger">{t("common.error")}</p>
            <Button type="button" variant="soft" size="sm" onClick={reload}>{t("common.retry")}</Button>
          </div>
        ) : (
          <>
            <Select
              label={t("frontend.business.province")}
              value={value.provinceId || null}
              options={provinces.map((item) => ({ value: item.id, label: item.name }))}
              onChange={chooseProvince}
            />
            <Select
              label={t("frontend.business.city")}
              value={value.cityId || null}
              options={visibleCities.map((item) => ({ value: item.id, label: item.name }))}
              onChange={chooseCity}
            />
            {neighborhoods.length > 0 ? (
              <Select
                label={t("frontend.business.neighborhood")}
                value={value.neighborhoodId || null}
                options={neighborhoods.map((item) => ({ value: item.id, label: item.name }))}
                onChange={(neighborhoodId) => patch({ neighborhoodId })}
              />
            ) : null}
          </>
        )}
        <Input
          label={t("frontend.business.mapPin")}
          value={value.mapPin}
          onChange={(event) => patch({ mapPin: event.target.value })}
          helperText={t("frontend.business.mapPinHint")}
        />
      </Card>

      <Card className="flex flex-col gap-3 p-4">
        <div>
          <h2 className="text-section text-text">{t("frontend.business.mapTitle")}</h2>
          <p className="mt-1 text-small text-text-muted">{t("frontend.business.mapHint")}</p>
        </div>
        <button
          type="button"
          aria-label={t("frontend.business.mapTitle")}
          onClick={chooseMap}
          className="relative h-44 w-full overflow-hidden rounded-lg border border-border bg-surface-2 text-start"
        >
          <span className="absolute inset-0 opacity-50" aria-hidden="true">
            <span className="absolute inset-x-0 top-1/3 border-t border-dashed border-primary/30" />
            <span className="absolute inset-x-0 top-2/3 border-t border-dashed border-primary/30" />
            <span className="absolute inset-y-0 start-1/3 border-s border-dashed border-primary/30" />
            <span className="absolute inset-y-0 start-2/3 border-s border-dashed border-primary/30" />
          </span>
          <span
            className="absolute grid size-9 -translate-x-1/2 -translate-y-full place-items-center rounded-full bg-primary text-on-primary shadow-lg"
            style={{ insetInlineStart: `${pinLeft}%`, top: `${pinTop}%` }}
            aria-hidden="true"
          >
            <IconMapPin className="icon-md" />
          </span>
        </button>
        <div className="grid grid-cols-2 gap-3">
          <Input
            label={t("frontend.business.latitude")}
            type="number"
            step="any"
            min={-90}
            max={90}
            dir="ltr"
            value={value.lat ?? ""}
            onChange={(event) => patch({ lat: event.target.value === "" ? null : Number(event.target.value) })}
          />
          <Input
            label={t("frontend.business.longitude")}
            type="number"
            step="any"
            min={-180}
            max={180}
            dir="ltr"
            value={value.lng ?? ""}
            onChange={(event) => patch({ lng: event.target.value === "" ? null : Number(event.target.value) })}
          />
        </div>
        <Button type="button" variant="soft" onClick={useCurrentLocation} disabled={locating}
          iconStart={<IconCrosshair className="icon-md" aria-hidden="true" />}>
          {locating ? t("frontend.business.locating") : t("frontend.business.useCurrentLocation")}
        </Button>
        {locationError ? <p role="alert" className="text-small text-danger">{locationError}</p> : null}
      </Card>
    </div>
  );
}
