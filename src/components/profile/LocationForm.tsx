import { IconMapPin } from "@tabler/icons-react";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/base/Button";
import { EmptyState } from "@/components/base/EmptyState";
import { ErrorState } from "@/components/base/ErrorState";
import { Input } from "@/components/base/Input";
import { Select } from "@/components/base/Select";
import { Skeleton } from "@/components/base/Skeleton";
import { useSession } from "@/composables/session";
import { useLocations } from "@/composables/useLocations";
import { t } from "@/i18n";

interface Coordinates {
  lat: number | null;
  lng: number | null;
}

/** Manual profile location plus optional browser geolocation (D29). */
export function LocationForm() {
  const { session, update } = useSession();
  const [cityId, setCityId] = useState(session.cityId);
  const [neighborhoodId, setNeighborhoodId] = useState(session.neighborhoodId ?? "");
  const [address, setAddress] = useState(session.addressText ?? "");
  const [coordinates, setCoordinates] = useState<Coordinates>({
    lat: session.lat ?? null,
    lng: session.lng ?? null,
  });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [locating, setLocating] = useState(false);
  const { cities, neighborhoods, loading, error: loadError, reload } = useLocations(cityId);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setCityId(session.cityId);
      setNeighborhoodId(session.neighborhoodId ?? "");
      setAddress(session.addressText ?? "");
      setCoordinates({ lat: session.lat ?? null, lng: session.lng ?? null });
    });
    return () => {
      active = false;
    };
  }, [session.cityId, session.neighborhoodId, session.addressText, session.lat, session.lng]);

  const locate = () => {
    setError("");
    setSaved(false);
    if (!("geolocation" in navigator)) {
      setError(t("profile.location.unsupported"));
      return;
    }
    setLocating(true);
    try {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCoordinates({ lat: position.coords.latitude, lng: position.coords.longitude });
          setLocating(false);
        },
        () => {
          setError(t("profile.location.permissionDenied"));
          setLocating(false);
        },
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
      );
    } catch {
      setError(t("profile.location.unsupported"));
      setLocating(false);
    }
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    setSaved(false);
    if (!cityId) {
      setError(t("profile.location.cityRequired"));
      return;
    }
    if (neighborhoods.length > 0 && !neighborhoodId) {
      setError(t("profile.location.neighborhoodRequired"));
      return;
    }
    update({
      cityId,
      citySelected: true,
      neighborhoodId: neighborhoodId || null,
      addressText: address,
      lat: coordinates.lat,
      lng: coordinates.lng,
    });
    setError("");
    setSaved(true);
  };

  if (loading) {
    return (
      <div aria-busy="true" aria-label={t("common.loading")} className="flex flex-col gap-3">
        <Skeleton className="h-20 w-full rounded-lg" />
        <Skeleton className="h-20 w-full rounded-lg" />
      </div>
    );
  }
  if (loadError) {
    return (
      <ErrorState
        message={t("common.error")}
        retryLabel={t("common.retry")}
        onRetry={reload}
      />
    );
  }
  if (cities.length === 0) {
    return (
      <EmptyState
        message={t("profile.location.emptyCities")}
        action={
          <Button variant="soft" size="sm" onClick={reload}>
            {t("common.retry")}
          </Button>
        }
      />
    );
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={save}>
      <Select
        label={t("profile.location.cityLabel")}
        options={cities.map((city) => ({ value: city.id, label: city.name }))}
        value={cityId}
        onChange={(next) => {
          setCityId(next);
          setNeighborhoodId("");
          setSaved(false);
        }}
        error={!cityId ? t("profile.location.cityRequired") : undefined}
      />
      {neighborhoods.length > 0 ? (
        <Select
          label={t("profile.location.neighborhoodRequiredLabel")}
          options={neighborhoods.map((item) => ({ value: item.id, label: item.name }))}
          value={neighborhoodId || null}
          onChange={setNeighborhoodId}
          placeholder={t("profile.location.neighborhoodPlaceholder")}
        />
      ) : null}
      <Input
        label={t("profile.location.addressLabel")}
        placeholder={t("profile.location.addressPlaceholder")}
        value={address}
        onChange={(event) => {
          setAddress(event.target.value);
          setSaved(false);
        }}
      />
      <div className="flex flex-col items-start gap-2">
        <Button
          variant="soft"
          size="sm"
          disabled={locating}
          onClick={locate}
          iconStart={<IconMapPin className="icon-md" aria-hidden="true" />}
        >
          {locating ? t("profile.location.locating") : t("profile.location.useMyLocation")}
        </Button>
        <p className="text-small text-text-muted">{t("profile.location.coordinatesHint")}</p>
      </div>
      {error ? (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      ) : null}
      {saved ? (
        <p role="status" className="text-small text-success">
          {t("profile.location.locationSaved")}
        </p>
      ) : null}
      <Button type="submit" block>
        {t("common.save")}
      </Button>
    </form>
  );
}
