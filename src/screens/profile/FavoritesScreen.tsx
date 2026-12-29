import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { useBackOrHome } from "@/lib/useBackOrHome";
import { BusinessCard } from "@/components/base/BusinessCard";
import { Button } from "@/components/base/Button";
import { EmptyState } from "@/components/base/EmptyState";
import favoritesEmptyImage from "@/assets/media/empty-state/favorites.png";
import { ErrorState } from "@/components/base/ErrorState";
import { Tabs } from "@/components/base/Tabs";
import { Skeleton } from "@/components/base/Skeleton";
import { StatusBadge } from "@/components/base/StatusBadge";
import { PageHeader } from "@/components/profile/PageHeader";
import { useFavorites } from "@/composables/favorites";
import { useSession } from "@/composables/session";
import { homeService } from "@/services";
import { t } from "@/i18n";
import { formatDecimal } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import type { HomeData } from "@/types/models";

/** Existing favorite cards, plus the new showcase online-booking filter. */
export function FavoritesScreen() {
  const navigate = useNavigate();
  const goBack = useBackOrHome();
  const { session } = useSession();
  const { favorites, toggle } = useFavorites();
  const [data, setData] = useState<HomeData | null>(null);
  const [modeFilter, setModeFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError(false);
        }
        return homeService.getHome(
          session.cityId,
          session.lat != null && session.lng != null ? { lat: session.lat, lng: session.lng } : null,
        );
      })
      .then((home) => {
        if (active) setData(home);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [session.cityId, session.lat, session.lng, revision]);

  const filtered = useMemo(() => {
    const nearby = data?.nearbyBusinesses ?? [];
    return nearby.filter(
      (item) =>
        favorites.has(item.id) && (modeFilter === "all" || (item.mode ?? "booking") === modeFilter),
    );
  }, [data, favorites, modeFilter]);

  const retry = () => setRevision((value) => value + 1);

  return (
    <>
    <main className="flex flex-col gap-4 px-4 pb-nav">
      <PageHeader title={t("profile.favorites.title")} onBack={goBack} />
      <Tabs
        label={t("profile.favorites.filterLabel")}
        items={[
          { id: "all", label: t("profile.favorites.all") },
          { id: "booking", label: t("profile.favorites.booking") },
          { id: "showcase", label: t("profile.favorites.showcase") },
        ]}
        value={modeFilter}
        onChange={setModeFilter}
      />
      {loading ? (
        <div aria-busy="true" aria-label={t("common.loading")} className="grid grid-cols-2 gap-3">
          <Skeleton className="h-32 w-full rounded-lg" />
          <Skeleton className="h-32 w-full rounded-lg" />
        </div>
      ) : error ? (
        <ErrorState message={t("common.error")} retryLabel={t("common.retry")} onRetry={retry} />
      ) : filtered.length === 0 ? (
        <EmptyState
          image={favoritesEmptyImage}
          message={t(modeFilter === "all" ? "profile.favorites.empty" : "profile.favorites.emptyFiltered")}
          action={
            modeFilter === "all" ? undefined : (
              <Button variant="soft" size="sm" onClick={() => setModeFilter("all")}>
                {t("profile.favorites.all")}
              </Button>
            )
          }
        />
      ) : (
        <ul className="grid grid-cols-2 gap-3">
          {filtered.map((item) => {
            const mode = item.mode ?? "booking";
            return (
              <li key={item.id} className="flex flex-col gap-2">
                <BusinessCard
                  name={item.name}
                  imageUrl={mediaUrl(item.coverUrl)}
                  logoUrl={item.logoUrl}
                  services={item.serviceNames}
                  isOpen={item.isOpen}
                  rating={formatDecimal(item.rating)}
                  ratingLabel={t("common.ratingLabel", { rating: formatDecimal(item.rating) })}
                  distance={t("common.distance", { value: formatDecimal(item.distanceKm) })}
                  favorite={favorites.has(item.id)}
                  onToggleFavorite={() => toggle(item.id)}
                  onOpen={() => {
                    if (item.hasDetail) navigate(`/business/${item.id}`);
                  }}
                />
                <StatusBadge tone={mode === "booking" ? "success" : "info"}>
                  {t(mode === "booking" ? "profile.favorites.onlineBooking" : "profile.favorites.presentationOnly")}
                </StatusBadge>
              </li>
            );
          })}
        </ul>
      )}
    </main>
    </>
  );
}
