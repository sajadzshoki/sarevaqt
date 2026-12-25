import { IconAdjustmentsHorizontal, IconX } from "@tabler/icons-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { BusinessCard } from "@/components/base/BusinessCard";
import { Button } from "@/components/base/Button";
import { Chip } from "@/components/base/Chip";
import { EmptyState } from "@/components/base/EmptyState";
import { PageHeader } from "@/components/base/PageHeader";
import { SearchField } from "@/components/base/SearchField";
import { SearchFiltersSheet } from "@/components/search/SearchFiltersSheet";
import { useFavorites } from "@/composables/favorites";
import { useLocations } from "@/composables/useLocations";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import {
  clearDiscoveryFilterParams,
  discoveryFiltersToParams,
  parseDiscoveryFilters,
} from "@/lib/discoveryFilters";
import { formatDecimal, formatNumber } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { discoveryService } from "@/services";
import type { DiscoveryFilters, DiscoveryResult } from "@/types/models";

interface ActiveChip {
  id: string;
  label: string;
  onRemove: () => void;
}

export function SearchScreen({ onOpenBusiness }: { onOpenBusiness: (id: string) => void }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryString = searchParams.toString();
  const { session } = useSession();
  const { favorites, toggle } = useFavorites();
  const [result, setResult] = useState<DiscoveryResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const cityId = searchParams.get("cityId") || session.cityId || "tehran";
  const { cities, neighborhoods: locationNeighborhoods } = useLocations(cityId);
  const filters = useMemo<DiscoveryFilters>(() => parseDiscoveryFilters(
    new URLSearchParams(queryString),
    cityId,
    session.lat ?? undefined,
    session.lng ?? undefined,
  ), [queryString, cityId, session.lat, session.lng]);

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

  const applyFilters = (next: DiscoveryFilters) => {
    setSearchParams(discoveryFiltersToParams(next, searchParams), { replace: true });
    setFiltersOpen(false);
  };
  const clearFilters = () => {
    setSearchParams(clearDiscoveryFilterParams(searchParams, cityId), { replace: true });
  };

  const categories = result?.categories ?? [];
  const neighborhoods = result?.neighborhoods ?? locationNeighborhoods;
  const businesses = result?.businesses ?? [];
  const chips: ActiveChip[] = [];
  if (filters.query) {
    chips.push({
      id: "query",
      label: t("search.chipQuery", { query: filters.query }),
      onRemove: () => update({ q: null }),
    });
  }
  if (filters.neighborhoodId) {
    chips.push({
      id: "neighborhood",
      label: t("search.chipNeighborhood", {
        neighborhood: neighborhoods.find((item) => item.id === filters.neighborhoodId)?.name ?? filters.neighborhoodId,
      }),
      onRemove: () => update({ neighborhood: null }),
    });
  }
  if (filters.categoryId && filters.categoryId !== "all") {
    chips.push({
      id: "category",
      label: t("search.chipCategory", {
        category: categories.find((item) => item.id === filters.categoryId)?.name ?? filters.categoryId,
      }),
      onRemove: () => update({ category: null }),
    });
  }
  const mode = filters.mode ?? (filters.onlineBooking ? "booking" : undefined);
  if (mode) {
    chips.push({
      id: "mode",
      label: t(mode === "booking" ? "search.onlineBooking" : "businessMode.showcase"),
      onRemove: () => update({ mode: null, online: null }),
    });
  }
  if (filters.minRating != null) {
    chips.push({
      id: "minRating",
      label: t("search.chipMinRating", { value: formatDecimal(filters.minRating) }),
      onRemove: () => update({ minRating: null }),
    });
  }
  if (filters.minReviews != null) {
    chips.push({
      id: "minReviews",
      label: t("search.chipMinReviews", { count: formatNumber(filters.minReviews) }),
      onRemove: () => update({ minReviews: null }),
    });
  }
  if (filters.verified) {
    chips.push({ id: "verified", label: t("search.verified"), onRemove: () => update({ verified: null }) });
  }
  if (filters.open) {
    chips.push({ id: "open", label: t("search.openNow"), onRemove: () => update({ open: null }) });
  }
  for (const key of filters.amenities ?? []) {
    chips.push({
      id: `amenity-${key}`,
      label: t("search.chipAmenity", { amenity: t(`business.amenities.${key}`) }),
      onRemove: () => {
        const remaining = (filters.amenities ?? []).filter((item) => item !== key);
        update({ amenities: remaining.length ? remaining.join(",") : null });
      },
    });
  }
  if (filters.sort === "distance") {
    chips.push({ id: "sort", label: t("search.distanceSort"), onRemove: () => update({ sort: null }) });
  }

  return (
    <>
      <main className="flex flex-col gap-5 px-4 pb-nav">
        <PageHeader
          title={
            <SearchField
              placeholder={t("home.searchPlaceholder")}
              value={filters.query ?? ""}
              onChange={(query) => update({ q: query || null })}
            />
          }
        />

        {chips.length > 0 ? (
          <section className="enter enter-1 flex flex-col gap-2" aria-label={t("search.activeFilters")}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-small text-text-muted">
                {t("search.activeCount", { count: formatNumber(chips.length) })}
              </span>
              <button type="button" className="pressable min-h-11 text-small text-primary" onClick={clearFilters}>
                {t("search.clearAll")}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {chips.map((chip) => (
                <Chip
                  key={chip.id}
                  aria-label={t("search.removeFilter", { label: chip.label })}
                  trailing={<IconX className="icon-sm" aria-hidden="true" />}
                  onClick={chip.onRemove}
                >
                  {chip.label}
                </Chip>
              ))}
            </div>
          </section>
        ) : null}

        <section className="flex flex-col gap-3" aria-live="polite">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-subtitle text-text">{t("search.results")}</h2>
            <Button
              variant={chips.length ? "primary" : "soft"}
              size="sm"
              iconStart={<IconAdjustmentsHorizontal className="icon-md" aria-hidden="true" />}
              onClick={() => setFiltersOpen(true)}
            >
              {t("search.filters")}
              {chips.length > 0 ? <span className="rounded-full bg-on-primary px-2 text-small text-primary">{formatNumber(chips.length)}</span> : null}
            </Button>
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
              action={<Button variant="soft" size="sm" onClick={clearFilters}>{t("search.clear")}</Button>}
            />
          )}
        </section>
      </main>

      {filtersOpen ? (
        <SearchFiltersSheet
          filters={filters}
          categories={categories}
          neighborhoods={neighborhoods}
          cities={cities}
          onApply={applyFilters}
          onClose={() => setFiltersOpen(false)}
        />
      ) : null}
    </>
  );
}
