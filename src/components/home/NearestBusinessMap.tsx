import { IconMap, IconMapPin, IconNavigation, IconRefresh } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/base/Button";
import { EmptyState } from "@/components/base/EmptyState";
import { SectionHeader } from "@/components/base/SectionHeader";
import { Skeleton } from "@/components/base/Skeleton";
import { t } from "@/i18n";
import { formatDecimal } from "@/lib/format";
import { MAP_DISCOVERY_LIMIT } from "@/lib/discoveryLimits";
import { discoveryService } from "@/services";
import type { BusinessSummary } from "@/types/models";

interface NearestBusinessMapProps {
  cityId: string;
  onOpenBusiness: (businessId: string) => void;
}

type MapStatus = "idle" | "locating" | "ready" | "denied" | "unsupported" | "error" | "empty";
interface MapPoint {
  business: BusinessSummary;
  lat: number;
  lng: number;
  x: number;
  y: number;
}

function publicMapPosition(business: BusinessSummary): { lat: number; lng: number } | null {
  // Booking-mode exact lat/lng are never read here. Only the coarse public
  // neighborhood projection is eligible; showcase retains its existing rule.
  if (business.mapLat != null && business.mapLng != null) {
    return { lat: business.mapLat, lng: business.mapLng };
  }
  if ((business.mode ?? "booking") === "showcase" && business.lat != null && business.lng != null) {
    return { lat: business.lat, lng: business.lng };
  }
  return null;
}

function makePoints(businesses: BusinessSummary[]): MapPoint[] {
  const points = businesses.map((business) => ({ business, position: publicMapPosition(business) }))
    .filter((item): item is { business: BusinessSummary; position: { lat: number; lng: number } } => item.position != null);
  if (points.length === 0) return [];
  const lats = points.map((item) => item.position.lat);
  const lngs = points.map((item) => item.position.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const latSpan = Math.max(maxLat - minLat, 0.01);
  const lngSpan = Math.max(maxLng - minLng, 0.01);
  return points.map(({ business, position }) => ({
    business,
    ...position,
    x: 10 + ((position.lng - minLng) / lngSpan) * 80,
    y: 15 + (1 - (position.lat - minLat) / latSpan) * 70,
  }));
}

/** A provider-free, approximate nearest-business map behind an explicit permission action. */
export function NearestBusinessMap({ cityId, onOpenBusiness }: NearestBusinessMapProps) {
  const [status, setStatus] = useState<MapStatus>("idle");
  const [points, setPoints] = useState<MapPoint[]>([]);

  const locate = () => {
    setStatus("locating");
    if (!("geolocation" in navigator)) {
      setStatus("unsupported");
      return;
    }
    try {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          Promise.resolve(discoveryService.search({
            cityId,
            sort: "distance",
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            limit: MAP_DISCOVERY_LIMIT,
          }))
            .then((result) => {
              const next = makePoints(result.businesses).slice(0, 6);
              setPoints(next);
              setStatus(next.length ? "ready" : "empty");
            })
            .catch(() => setStatus("error"));
        },
        () => setStatus("denied"),
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
      );
    } catch {
      setStatus("unsupported");
    }
  };

  const message = status === "denied"
    ? t("home.nearestMapDenied")
    : status === "unsupported"
      ? t("home.nearestMapUnsupported")
      : t("home.nearestMapError");

  return (
    <section className="enter enter-5 flex flex-col gap-3" aria-label={t("home.nearestMap")}>
      <SectionHeader title={t("home.nearestMap")} icon={IconMap} />
      {status === "idle" ? (
        <div className="rounded-lg border border-border bg-surface p-4 shadow-card">
          <p className="text-small text-text-muted">{t("home.nearestMapHint")}</p>
          <Button variant="soft" size="sm" className="mt-3" onClick={locate} iconStart={<IconNavigation className="icon-md" aria-hidden="true" />}>
            {t("home.nearestMapAction")}
          </Button>
        </div>
      ) : null}
      {status === "locating" ? <Skeleton className="h-56 w-full rounded-lg" /> : null}
      {status === "denied" || status === "unsupported" || status === "error" ? (
        <div className="rounded-lg border border-border bg-surface p-4">
          <p role="status" className="text-small text-text-muted">{message}</p>
          <Button variant="soft" size="sm" className="mt-3" onClick={locate} iconStart={<IconRefresh className="icon-sm" aria-hidden="true" />}>
            {t("common.retry")}
          </Button>
        </div>
      ) : null}
      {status === "empty" ? <EmptyState message={t("home.emptyNearby")} /> : null}
      {status === "ready" ? (
        <div className="flex flex-col gap-3">
          <div className="relative h-56 overflow-hidden rounded-lg border border-border bg-gradient-placeholder" dir="ltr">
            <svg className="absolute inset-0 size-full text-border" viewBox="0 0 400 220" preserveAspectRatio="none" aria-hidden="true">
              <path d="M-20 70 C90 20 180 120 420 45 M-30 180 C110 110 250 210 430 135 M90 -20 C130 80 80 150 120 240 M300 -20 C250 90 330 160 280 240" fill="none" stroke="currentColor" strokeWidth="10" opacity="0.45" />
              <path d="M-20 70 C90 20 180 120 420 45 M-30 180 C110 110 250 210 430 135 M90 -20 C130 80 80 150 120 240 M300 -20 C250 90 330 160 280 240" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="8 10" />
            </svg>
            {points.map((point) => (
              <button
                key={point.business.id}
                type="button"
                className="pressable absolute grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-primary text-on-primary shadow-float"
                style={{ left: `${point.x}%`, top: `${point.y}%` }}
                aria-label={point.business.name}
                onClick={() => point.business.hasDetail && onOpenBusiness(point.business.id)}
              >
                <IconMapPin className="icon-md" aria-hidden="true" />
              </button>
            ))}
          </div>
          <p className="text-small text-text-muted">{t("home.nearestMapApproximate")}</p>
          <ul className="grid gap-2">
            {points.map((point) => (
              <li key={point.business.id}>
                <button
                  type="button"
                  className="flex min-h-11 w-full items-center gap-2 rounded-md bg-surface px-3 text-start text-small text-text shadow-card"
                  onClick={() => point.business.hasDetail && onOpenBusiness(point.business.id)}
                >
                  <IconMapPin className="icon-sm text-primary" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate font-bold">{point.business.name}</span>
                  <span className="text-text-muted">{t("common.distance", { value: formatDecimal(point.business.distanceKm) })}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
