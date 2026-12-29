import { IconAdjustmentsHorizontal, IconX } from "@tabler/icons-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { BusinessCard } from "@/components/base/BusinessCard";
import { Button } from "@/components/base/Button";
import { Chip } from "@/components/base/Chip";
import { EmptyState } from "@/components/base/EmptyState";
import searchEmptyImage from "@/assets/media/empty-state/search.png";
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

interface CachedSearch {
  result: DiscoveryResult;
  scrollY: number;
}

const PAGE_SIZE = 15;
const NEXT_PAGE_DELAY_MS = 500;
const searchCache = new Map<string, CachedSearch>();

export function SearchScreen({ onOpenBusiness }: { onOpenBusiness: (id: string) => void }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryString = searchParams.toString();
  const { session } = useSession();
  const { favorites, toggle } = useFavorites();
  const [result, setResult] = useState<DiscoveryResult | null>(() => searchCache.get(queryString)?.result ?? null);
  const [loading, setLoading] = useState(() => !searchCache.get(queryString));
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const resultRef = useRef<DiscoveryResult | null>(result);
  const queryStringRef = useRef(queryString);
  const loadingMoreRef = useRef(false);
  const requestVersion = useRef(0);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const cityParam = searchParams.get("cityId");
  const cityId = cityParam || session.cityId || "tehran";
  // A non-profile city changes only the search scope; profile coordinates
  // must not leak into distances or distance sorting for another city.
  const isProfileCity = !cityParam || cityId === session.cityId;
  const { cities, neighborhoods: locationNeighborhoods } = useLocations(cityId);
  const filters = useMemo<DiscoveryFilters>(() => parseDiscoveryFilters(
    new URLSearchParams(queryString),
    cityId,
    isProfileCity ? session.lat ?? undefined : undefined,
    isProfileCity ? session.lng ?? undefined : undefined,
  ), [queryString, cityId, isProfileCity, session.lat, session.lng]);

  useEffect(() => {
    resultRef.current = result;
    queryStringRef.current = queryString;
  }, [result, queryString]);

  useEffect(() => {
    let active = true;
    const version = ++requestVersion.current;
    loadingMoreRef.current = false;
    const cached = searchCache.get(queryString);
    Promise.resolve()
      .then(() => {
        if (!active || requestVersion.current !== version) return undefined;
        setLoadingMore(false);
        if (cached) {
          setResult(cached.result);
          setLoading(false);
          setError(false);
          requestAnimationFrame(() => {
            if (active) requestAnimationFrame(() => {
              if (active) window.scrollTo(0, cached.scrollY);
            });
          });
          return undefined;
        }
        setResult(null);
        setLoading(true);
        setError(false);
        window.scrollTo(0, 0);
        return discoveryService.search({ ...filters, offset: 0, limit: PAGE_SIZE });
      })
      .then((data) => {
        if (data && active && requestVersion.current === version) setResult(data);
      })
      .catch(() => {
        if (active && requestVersion.current === version) setError(true);
      })
      .finally(() => {
        if (active && requestVersion.current === version) setLoading(false);
      });
    return () => { active = false; };
  }, [filters, queryString]);

  const loadMore = useCallback(() => {
    const current = resultRef.current;
    if (!current?.hasMore || loadingMoreRef.current || loading) return;
    const key = queryStringRef.current;
    const version = requestVersion.current;
    const offset = current.businesses.length;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    window.setTimeout(() => {
      if (requestVersion.current !== version || queryStringRef.current !== key) {
        loadingMoreRef.current = false;
        setLoadingMore(false);
        return;
      }
      Promise.resolve(discoveryService.search({ ...filters, offset, limit: PAGE_SIZE }))
        .then((data) => {
          if (requestVersion.current !== version || queryStringRef.current !== key) return;
          setResult((previous) => previous ? {
            ...data,
            businesses: [...previous.businesses, ...data.businesses],
          } : data);
        })
        .catch(() => {
          if (requestVersion.current === version && queryStringRef.current === key) setError(true);
        })
        .finally(() => {
          if (requestVersion.current === version && queryStringRef.current === key) {
            loadingMoreRef.current = false;
            setLoadingMore(false);
          }
        });
    }, NEXT_PAGE_DELAY_MS);
  }, [filters, loading]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !result?.hasMore || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) loadMore();
    }, { rootMargin: "250px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [loadMore, result?.hasMore, result?.businesses.length]);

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

  const openBusiness = (businessId: string) => {
    // Capture before the route transition can scroll the detail page to zero.
    const current = resultRef.current;
    const scrollY = window.scrollY;
    if (current) searchCache.set(queryStringRef.current, { result: current, scrollY });
    onOpenBusiness(businessId);
  };

  const categories = result?.categories ?? [];
  const neighborhoods = result?.neighborhoods ?? locationNeighborhoods;
  const businesses = result?.businesses ?? [];
  const chips: ActiveChip[] = [];
  if (filters.query) {
    chips.push({ id: "query", label: t("search.chipQuery", { query: filters.query }), onRemove: () => update({ q: null }) });
  }
  if (filters.neighborhoodId) {
    chips.push({
      id: "neighborhood",
      label: t("search.chipNeighborhood", { neighborhood: neighborhoods.find((item) => item.id === filters.neighborhoodId)?.name ?? "" }),
      onRemove: () => update({ neighborhood: null }),
    });
  }
  if (filters.categoryId && filters.categoryId !== "all") {
    chips.push({
      id: "category",
      label: t("search.chipCategory", { category: categories.find((item) => item.id === filters.categoryId)?.name ?? filters.categoryId }),
      onRemove: () => update({ category: null }),
    });
  }
  const mode = filters.mode ?? (filters.onlineBooking ? "booking" : undefined);
  if (mode) {
    chips.push({ id: "mode", label: t(mode === "booking" ? "search.onlineBooking" : "businessMode.showcase"), onRemove: () => update({ mode: null, online: null }) });
  }
  if (filters.minRating != null) {
    chips.push({ id: "minRating", label: t("search.chipMinRating", { value: formatDecimal(filters.minRating) }), onRemove: () => update({ minRating: null }) });
  }
  if (filters.minReviews != null) {
    chips.push({ id: "minReviews", label: t("search.chipMinReviews", { count: formatNumber(filters.minReviews) }), onRemove: () => update({ minReviews: null }) });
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
        <PageHeader title={t("search.title")} />
        <section className="enter enter-1" aria-label={t("search.title")}>
          <SearchField
            placeholder={t("home.searchPlaceholder")}
            value={filters.query ?? ""}
            onChange={(query) => update({ q: query || null })}
          />
        </section>

        {chips.length > 0 ? (
          <section className="enter enter-1 flex flex-col gap-2" aria-label={t("search.activeFilters")}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-small text-text-muted">{t("search.activeCount", { count: formatNumber(chips.length) })}</span>
              <button type="button" className="pressable min-h-11 text-small text-primary" onClick={clearFilters}>{t("search.clearAll")}</button>
            </div>
            <div className="flex flex-wrap gap-2">
              {chips.map((chip) => (
                <Chip key={chip.id} aria-label={t("search.removeFilter", { label: chip.label })} trailing={<IconX className="icon-sm" aria-hidden="true" />} onClick={chip.onRemove}>
                  {chip.label}
                </Chip>
              ))}
            </div>
          </section>
        ) : null}

        <section className="flex flex-col gap-3" aria-live="polite">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex flex-wrap items-baseline gap-2 text-subtitle text-text">
              {t("search.results")}
              {result ? (
                <span className="text-small font-bold text-text-muted">
                  {t("search.totalResults", { count: formatNumber(result.total ?? businesses.length) })}
                </span>
              ) : null}
            </h2>
            <Button variant={chips.length ? "primary" : "soft"} size="sm" iconStart={<IconAdjustmentsHorizontal className="icon-md" aria-hidden="true" />} onClick={() => setFiltersOpen(true)}>
              {t("search.filters")}
              {chips.length > 0 ? <span className="rounded-full bg-on-primary px-2 text-small text-primary">{formatNumber(chips.length)}</span> : null}
            </Button>
          </div>
          {error && businesses.length === 0 ? <EmptyState message={t("common.error")} /> : null}
          {loading && businesses.length === 0 ? <EmptyState message={t("common.loading")} /> : null}
          {businesses.length ? (
            <ul className="grid grid-cols-2 gap-3">
              {businesses.map((item) => (
                <li key={item.id}>
                  <BusinessCard
                    name={item.name}
                    imageUrl={mediaUrl(item.coverUrl)}
                    logoUrl={item.logoUrl}
                    services={item.serviceNames}
                    isOpen={item.isOpen}
                    rating={formatDecimal(item.rating)}
                    ratingLabel={t("common.ratingLabel", { rating: formatDecimal(item.rating) })}
                    distance={isProfileCity && session.lat != null && session.lng != null
                      ? t("common.distance", { value: formatDecimal(item.distanceKm) })
                      : neighborhoods.find((neighborhood) => neighborhood.id === item.neighborhoodId)?.name ?? ""}
                    favorite={favorites.has(item.id)}
                    onToggleFavorite={() => toggle(item.id)}
                    onOpen={() => item.hasDetail && openBusiness(item.id)}
                  />
                </li>
              ))}
            </ul>
          ) : !loading && !error ? (
            <EmptyState bare image={searchEmptyImage} message={t("search.empty")} action={<Button variant="soft" size="sm" onClick={clearFilters}>{t("search.clear")}</Button>} />
          ) : null}
          {error && businesses.length > 0 ? <p role="alert" className="text-small text-danger">{t("common.error")}</p> : null}
          {loadingMore ? <p role="status" className="py-3 text-center text-small text-text-muted">{t("search.loadingMore")}</p> : null}
          {result?.hasMore ? <div ref={sentinelRef} className="h-1" aria-hidden="true" /> : null}
        </section>
      </main>

      {filtersOpen ? (
        <SearchFiltersSheet filters={filters} categories={categories} neighborhoods={neighborhoods} cities={cities} onApply={applyFilters} onClose={() => setFiltersOpen(false)} />
      ) : null}
    </>
  );
}
