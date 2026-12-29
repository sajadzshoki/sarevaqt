import { useState } from "react";
import { BottomSheet } from "@/components/base/BottomSheet";
import { Button } from "@/components/base/Button";
import { useLocations } from "@/composables/useLocations";
import { Chip } from "@/components/base/Chip";
import { SearchField } from "@/components/base/SearchField";
import { Select } from "@/components/base/Select";
import { t } from "@/i18n";
import { amenityKeys } from "@/lib/discoveryFilters";
import { formatDecimal, formatNumber } from "@/lib/format";
import type { BusinessMode, Category, City, DiscoveryFilters, Neighborhood } from "@/types/models";

const ratingPresets = [3, 4, 4.5];
const reviewPresets = [10, 50, 100];

interface SearchFiltersSheetProps {
  filters: DiscoveryFilters;
  categories: Category[];
  neighborhoods: Neighborhood[];
  cities: City[];
  onApply: (filters: DiscoveryFilters) => void;
  onClose: () => void;
}

/** Draft-based full-screen filter editor; applying is the only URL write. */
export function SearchFiltersSheet({
  filters,
  categories,
  neighborhoods,
  cities,
  onApply,
  onClose,
}: SearchFiltersSheetProps) {
  const [draft, setDraft] = useState<DiscoveryFilters>(filters);
  // Neighborhoods follow the draft city, so switching city never offers
  // the previous city's areas (the applied city's list comes from props).
  const { neighborhoods: liveNeighborhoods } = useLocations(draft.cityId);
  const neighborhoodItems = draft.cityId === filters.cityId ? neighborhoods : liveNeighborhoods;
  const patch = (value: Partial<DiscoveryFilters>) => setDraft((current) => ({ ...current, ...value }));
  const mode = draft.mode ?? (draft.onlineBooking ? "booking" : "all");
  const cityOptions = cities.some((city) => city.id === draft.cityId)
    ? cities.map((city) => ({ value: city.id, label: city.name }))
    : [{ value: draft.cityId, label: draft.cityId }, ...cities.map((city) => ({ value: city.id, label: city.name }))];
  const categoryOptions = [
    { value: "all", label: t("search.allCategories") },
    ...categories.filter((category) => category.id !== "all").map((category) => ({ value: category.id, label: category.name })),
  ];
  const clearDraft = (): DiscoveryFilters => ({
    ...draft,
    neighborhoodId: undefined,
    query: undefined,
    categoryId: "all",
    mode: undefined,
    onlineBooking: undefined,
    minRating: undefined,
    minReviews: undefined,
    verified: undefined,
    open: undefined,
    amenities: undefined,
    sort: "rating",
  });

  return (
    <BottomSheet
      open
      fullScreen
      onOpenChange={(next) => { if (!next) onClose(); }}
      title={t("search.filtersTitle")}
      description={t("search.filtersDescription")}
      footer={(
        <div className="flex gap-2">
          <Button variant="soft" className="flex-1" onClick={() => onApply(clearDraft())}>
            {t("search.clearAll")}
          </Button>
          <Button className="flex-1" onClick={() => onApply(draft)}>
            {t("search.apply")}
          </Button>
        </div>
      )}
    >
      <div className="flex flex-col gap-5">
        <SearchField
          placeholder={t("home.searchPlaceholder")}
          value={draft.query ?? ""}
          onChange={(query) => patch({ query: query || undefined })}
        />

        <Select
          label={t("profile.location.cityLabel")}
          options={cityOptions}
          value={draft.cityId}
          onChange={(value) => patch({ cityId: value, neighborhoodId: undefined })}
          helperText={t("search.citySearchHint")}
        />

        <Select
          label={t("search.neighborhoodLabel")}
          options={[
            { value: "", label: t("search.allNeighborhoods") },
            ...neighborhoodItems.map((item) => ({ value: item.id, label: item.name })),
          ]}
          value={draft.neighborhoodId ?? ""}
          onChange={(value) => patch({ neighborhoodId: value || undefined })}
        />
        <Select
          label={t("search.categoryLabel")}
          options={categoryOptions}
          value={draft.categoryId ?? "all"}
          onChange={(value) => patch({ categoryId: value })}
        />
        <Select
          label={t("search.modeLabel")}
          options={[
            { value: "all", label: t("search.allModes") },
            { value: "booking", label: t("businessMode.booking") },
            { value: "showcase", label: t("businessMode.showcase") },
          ]}
          value={mode}
          onChange={(value) => {
            const nextMode: BusinessMode | undefined = value === "booking" || value === "showcase" ? value : undefined;
            patch({ mode: nextMode, onlineBooking: nextMode ? nextMode === "booking" : undefined });
          }}
        />

        <div className="grid grid-cols-2 gap-3">
          <Select
            label={t("search.minRatingLabel")}
            options={[
              { value: "", label: t("search.anyRating") },
              ...ratingPresets.map((value) => ({
                value: String(value),
                label: t("search.ratingAtLeast", { value: formatDecimal(value) }),
              })),
              ...(draft.minRating != null && !ratingPresets.includes(draft.minRating) ? [{
                value: String(draft.minRating),
                label: t("search.ratingAtLeast", { value: formatDecimal(draft.minRating) }),
              }] : []),
            ]}
            value={draft.minRating?.toString() ?? ""}
            onChange={(value) => patch({ minRating: value ? Number(value) : undefined })}
          />
          <Select
            label={t("search.minReviewsLabel")}
            options={[
              { value: "", label: t("search.anyReviews") },
              ...reviewPresets.map((value) => ({
                value: String(value),
                label: t("search.reviewsAtLeast", { count: formatNumber(value) }),
              })),
              ...(draft.minReviews != null && !reviewPresets.includes(draft.minReviews) ? [{
                value: String(draft.minReviews),
                label: t("search.reviewsAtLeast", { count: formatNumber(draft.minReviews) }),
              }] : []),
            ]}
            value={draft.minReviews?.toString() ?? ""}
            onChange={(value) => patch({ minReviews: value ? Number(value) : undefined })}
          />
        </div>

        <Select
          label={t("search.sortLabel")}
          options={[
            { value: "rating", label: t("search.ratingSort") },
            { value: "distance", label: t("search.distanceSort") },
          ]}
          value={draft.sort ?? "rating"}
          onChange={(value) => patch({ sort: value === "distance" ? "distance" : "rating" })}
        />

        <div className="flex flex-wrap gap-2" aria-label={t("search.statusFilters")}>
          <Chip aria-pressed={draft.open === true} onClick={() => patch({ open: draft.open ? undefined : true })}>
            {t("search.openNow")}
          </Chip>
        </div>

        <section className="flex flex-col gap-2" aria-label={t("search.amenitiesLabel")}>
          <h2 className="text-section text-text">{t("search.amenitiesLabel")}</h2>
          <div className="flex flex-wrap gap-2">
            {amenityKeys.map((key) => {
              const selected = draft.amenities?.includes(key) ?? false;
              return (
                <Chip
                  key={key}
                  aria-pressed={selected}
                  onClick={() => patch({
                    amenities: selected
                      ? draft.amenities?.filter((item) => item !== key)
                      : [...(draft.amenities ?? []), key],
                  })}
                >
                  {t(`business.amenities.${key}`)}
                </Chip>
              );
            })}
          </div>
        </section>
      </div>
    </BottomSheet>
  );
}
