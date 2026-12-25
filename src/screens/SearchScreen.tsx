import {
  IconBarbellFilled,
  IconCarFilled,
  IconChevronDown,
  IconHeartFilled,
  IconLayoutGridFilled,
  IconMapPin,
  IconScissors,
  type Icon,
} from "@tabler/icons-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { BusinessCard } from "@/components/base/BusinessCard";
import { Button } from "@/components/base/Button";
import { CategoryTile } from "@/components/base/CategoryTile";
import { Chip } from "@/components/base/Chip";
import { CustomerBottomNav } from "@/components/customer/CustomerBottomNav";
import { EmptyState } from "@/components/base/EmptyState";
import { Logo } from "@/components/base/Logo";
import { SearchField } from "@/components/base/SearchField";
import { useFavorites } from "@/composables/favorites";
import { useLocations } from "@/composables/useLocations";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { formatDecimal } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { discoveryService } from "@/services";
import type { CategoryIcon, DiscoveryFilters, DiscoveryResult } from "@/types/models";

const categoryIcons: Record<CategoryIcon, Icon> = {
  grid: IconLayoutGridFilled,
  barbell: IconBarbellFilled,
  scissors: IconScissors,
  heart: IconHeartFilled,
  car: IconCarFilled,
};

export function SearchScreen({ onOpenBusiness }: { onOpenBusiness: (id: string) => void }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryString = searchParams.toString();
  const { session } = useSession();
  const { favorites, toggle } = useFavorites();
  const [result, setResult] = useState<DiscoveryResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const cityId = searchParams.get("cityId") || session.cityId || "tehran";
  const { cities } = useLocations(cityId);
  const filters = useMemo<DiscoveryFilters>(() => {
    const params = new URLSearchParams(queryString);
    const neighborhoodId = params.get("neighborhood") || undefined;
    return {
      cityId,
      neighborhoodId,
      query: params.get("q") || undefined,
      categoryId: params.get("category") || "all",
      onlineBooking: params.get("online") === "true",
      sort: params.get("sort") === "distance" ? "distance" : "rating",
      lat: session.lat ?? undefined,
      lng: session.lng ?? undefined,
    };
  }, [queryString, cityId, session.lat, session.lng]);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError(false);
        }
        return discoveryService.search(filters);
      })
      .then((data) => {
        if (active) setResult(data);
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
  }, [filters]);

  const update = (patch: Record<string, string | boolean | null>) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(patch)) {
      if (value == null || value === "" || value === false) next.delete(key);
      else next.set(key, String(value));
    }
    setSearchParams(next, { replace: true });
  };

  const categories = result?.categories ?? [];
  const neighborhoods = result?.neighborhoods ?? [];
  const businesses = result?.businesses ?? [];
  const selectedNeighborhood = neighborhoods.find((item) => item.id === filters.neighborhoodId);

  return (
    <>
      <main className="flex flex-col gap-5 px-4 pb-nav pt-safe">
        <header className="flex items-center gap-3">
          <Logo />
          <label className="ms-auto flex min-h-11 items-center gap-1 rounded-full border border-border bg-gradient-card px-3 shadow-card">
            <IconMapPin className="icon-sm text-primary" aria-hidden="true" />
            <span className="sr-only">{t("search.cityLabel")}</span>
            <select
              aria-label={t("search.cityLabel")}
              value={cityId}
              onChange={(event) => update({ cityId: event.target.value, neighborhood: null })}
              className="bg-transparent text-small text-text outline-none"
            >
              {cities.map((city) => <option key={city.id} value={city.id}>{city.name}</option>)}
              {!cities.some((city) => city.id === cityId) && <option value={cityId}>{cityId}</option>}
            </select>
            <IconChevronDown className="icon-sm" aria-hidden="true" />
          </label>
        </header>

        <section className="flex flex-col gap-3" aria-label={t("search.title")}>
          <h1 className="text-title text-text">{t("search.title")}</h1>
          <SearchField
            placeholder={t("home.searchPlaceholder")}
            value={filters.query ?? ""}
            onChange={(query) => update({ q: query || null })}
          />
          <div className="flex flex-wrap gap-2">
            <Chip
              aria-pressed={filters.onlineBooking === true}
              onClick={() => update({ online: !filters.onlineBooking })}
            >
              {t("search.onlineBooking")}
            </Chip>
            <Chip
              aria-pressed={filters.sort === "distance"}
              onClick={() => update({ sort: filters.sort === "distance" ? null : "distance" })}
            >
              {t("search.distanceSort")}
            </Chip>
          </div>
          <label className="flex min-h-11 items-center gap-2 text-small text-text-muted">
            <span>{t("search.neighborhoodLabel")}</span>
            <select
              aria-label={t("search.neighborhoodLabel")}
              value={filters.neighborhoodId ?? ""}
              onChange={(event) => update({ neighborhood: event.target.value || null })}
              className="min-h-11 rounded-md border border-border bg-gradient-card px-3 text-small text-text outline-none"
            >
              <option value="">{t("search.allNeighborhoods")}</option>
              {neighborhoods.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
        </section>

        <section className="flex flex-col gap-3" aria-label={t("home.categories")}>
          <ul className="grid grid-cols-5 gap-2">
            {categories.map((category) => (
              <li key={category.id}>
                <CategoryTile
                  icon={categoryIcons[category.icon]}
                  label={category.name}
                  tone={category.icon === "heart" ? "health" : "violet"}
                  selected={(filters.categoryId ?? "all") === category.id}
                  onClick={() => update({ category: category.id === "all" ? null : category.id })}
                />
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-3" aria-live="polite">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-subtitle text-text">{t("search.results")}</h2>
            {selectedNeighborhood && <span className="text-small text-text-muted">{selectedNeighborhood.name}</span>}
          </div>
          {error ? (
            <EmptyState message={t("common.error")} />
          ) : loading ? (
            <EmptyState message={t("common.loading")} />
          ) : businesses.length ? (
            <ul className="grid grid-cols-2 gap-3">
              {businesses.map((item) => (
                <li key={item.id}>
                  <BusinessCard
                    name={item.name}
                    imageUrl={mediaUrl(item.coverUrl)}
                    rating={formatDecimal(item.rating)}
                    ratingLabel={t("common.ratingLabel", { rating: formatDecimal(item.rating) })}
                    distance={session.lat != null && session.lng != null
                      ? t("common.distance", { value: formatDecimal(item.distanceKm) })
                      : item.neighborhoodId ?? ""}
                    favorite={favorites.has(item.id)}
                    onToggleFavorite={() => toggle(item.id)}
                    onOpen={() => item.hasDetail && onOpenBusiness(item.id)}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              message={t("search.empty")}
              action={<Button variant="soft" size="sm" onClick={() => setSearchParams({}, { replace: true })}>{t("search.clear")}</Button>}
            />
          )}
        </section>
      </main>
      <CustomerBottomNav />
    </>
  );
}
