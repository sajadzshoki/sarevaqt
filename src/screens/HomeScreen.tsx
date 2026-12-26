import {
  IconArrowLeft,
  IconBarbell,
  IconCar,
  IconClock,
  IconGridDots,
  IconHeart,
  IconHistory,
  IconMapPin,
  IconScissors,
  IconStar,
  type Icon,
} from "@tabler/icons-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import calendarIllustration from "@/assets/media/illustrations/calendar.webp";
import { NearestBusinessMap } from "@/components/home/NearestBusinessMap";
import { BusinessCard } from "@/components/base/BusinessCard";
import { Carousel } from "@/components/base/Carousel";
import { Button } from "@/components/base/Button";
import { CategoryTile } from "@/components/base/CategoryTile";
import { CloudBackdrop } from "@/components/base/CloudBackdrop";
import { EmptyState } from "@/components/base/EmptyState";
import { ErrorState } from "@/components/base/ErrorState";
import { Logo } from "@/components/base/Logo";
import { PageHeader } from "@/components/base/PageHeader";
import { PromoBanner } from "@/components/base/PromoBanner";
import { SearchField } from "@/components/base/SearchField";
import { SectionHeader } from "@/components/base/SectionHeader";
import { Skeleton } from "@/components/base/Skeleton";
import { useFavorites } from "@/composables/favorites";
import { useHomeData } from "@/composables/useHomeData";
import { useHomeDiscovery } from "@/composables/useHomeDiscovery";
import { useNotifications } from "@/composables/useNotifications";
import { useSession } from "@/composables/session";
import type { BusinessSummary, CategoryIcon, Neighborhood } from "@/types/models";
import { t } from "@/i18n";
import { categoryImageUrl } from "@/lib/categoryArtwork";
import { formatDecimal, formatPercent } from "@/lib/format";
import { mediaUrl } from "@/lib/media";

interface HomeScreenProps {
  onOpenBusiness: (businessId: string) => void;
}

interface BusinessCarouselProps {
  items: BusinessSummary[];
  favorites: ReadonlySet<string>;
  toggle: (businessId: string) => void;
  onOpenBusiness: (businessId: string) => void;
  showDistance: boolean;
  neighborhoods: readonly Neighborhood[];
}

const categoryIcons: Record<CategoryIcon, Icon> = {
  grid: IconGridDots,
  barbell: IconBarbell,
  scissors: IconScissors,
  heart: IconHeart,
  car: IconCar,
};

function neighborhoodLabel(item: BusinessSummary, neighborhoods: readonly Neighborhood[]): string {
  return neighborhoods.find((neighborhood) => neighborhood.id === item.neighborhoodId)?.name ?? "";
}

function BusinessCarousel({ items, favorites, toggle, onOpenBusiness, showDistance, neighborhoods }: BusinessCarouselProps) {
  return (
    <Carousel
      items={items}
      getKey={(item) => item.id}
      itemClassName="w-40"
      renderItem={(item) => (
        <BusinessCard
          name={item.name}
          imageUrl={mediaUrl(item.coverUrl)}
          logoUrl={item.logoUrl}
          services={item.serviceNames}
          isOpen={item.isOpen}
          rating={formatDecimal(item.rating)}
          ratingLabel={t("common.ratingLabel", { rating: formatDecimal(item.rating) })}
          distance={showDistance
            ? t("common.distance", { value: formatDecimal(item.distanceKm) })
            : neighborhoodLabel(item, neighborhoods)}
          favorite={favorites.has(item.id)}
          onToggleFavorite={() => toggle(item.id)}
          onOpen={() => { if (item.hasDetail) onOpenBusiness(item.id); }}
        />
      )}
    />
  );
}

interface DiscoverySectionProps extends BusinessCarouselProps {
  title: string;
  icon?: Icon;
  imageUrl?: string;
}

function DiscoverySection({ title, icon, imageUrl, ...carouselProps }: DiscoverySectionProps) {
  if (carouselProps.items.length === 0) return null;
  return (
    <section className="enter enter-5 flex flex-col gap-3">
      <SectionHeader title={title} icon={icon} imageUrl={imageUrl} />
      <BusinessCarousel {...carouselProps} />
    </section>
  );
}

export function HomeScreen({ onOpenBusiness }: HomeScreenProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const { favorites, toggle } = useFavorites();
  const { session } = useSession();
  const discovery = useHomeDiscovery();
  const { hasUnread } = useNotifications();
  const { categories, promotion, nearbyBusinesses } = useHomeData();
  // The card photo grows into the cover only for businesses with a detail route.
  const detailBusinessId = nearbyBusinesses.find((item) => item.hasDetail)?.id;
  const showDistance = session.lat != null && session.lng != null;
  const openSearch = (categoryId?: string, searchQuery = "") => {
    const params = new URLSearchParams({ cityId: session.cityId });
    if (categoryId && categoryId !== "all") params.set("category", categoryId);
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    navigate(`/search?${params.toString()}`);
  };
  const carouselProps = { favorites, toggle, onOpenBusiness, showDistance, neighborhoods: discovery.neighborhoods };
  const bestGroups = categories
    .filter((category) => category.id !== "all")
    .map((category) => ({
      category,
      items: discovery.businesses
        .filter((business) => business.categoryId === category.id)
        .sort((a, b) => b.rating - a.rating || (b.reviewCount ?? 0) - (a.reviewCount ?? 0))
        .slice(0, 4),
    }))
    .filter((group) => group.items.length > 0);
  const overallBest = [...discovery.businesses]
    .sort((a, b) => b.rating - a.rating || (b.reviewCount ?? 0) - (a.reviewCount ?? 0))
    .slice(0, 4);
  const loaded = !discovery.error && !discovery.loading;

  return (
    <>
      <main className="flex flex-col gap-5 px-4 pb-nav">
        <PageHeader
          home
          className="enter enter-0"
          title={<Logo />}
          notificationDot={hasUnread}
        />

        {/* Physical layout: headline on the right, calendar illustration on the left. */}
        <section className="enter enter-1 relative isolate flex flex-row items-center gap-2">
          <div className="min-w-0 flex-1 text-start">
            <h1 className="font-display text-display-hero text-text">
              <span className="block">{t("home.hero.line1")}</span>
              <span className="block whitespace-nowrap">
                <span className="text-accent">{t("home.hero.line2Start")}</span>{" "}
                {t("home.hero.line2End")}
              </span>
            </h1>
            <p className="mt-1 text-body text-text-muted">{t("home.hero.subtitle")}</p>
          </div>
          <div className="relative shrink-0">
            <CloudBackdrop />
            <img
              src={calendarIllustration}
              alt=""
              width={340}
              height={350}
              className="animate-float relative h-auto w-36 xs:w-40"
            />
          </div>
        </section>

        <div className="enter enter-2">
          <SearchField
            placeholder={t("home.searchPlaceholder")}
            value={query}
            onChange={setQuery}
            onSubmit={() => openSearch(undefined, query)}
            submitLabel={t("search.submit")}
          />
        </div>

        {categories.length > 0 ? (
          <section aria-label={t("home.categories")} className="enter enter-3 grid grid-cols-4 gap-2">
            {categories.map((category) => {
              const TileIcon = categoryIcons[category.icon];
              return (
                <CategoryTile
                  key={category.id}
                  icon={TileIcon}
                  label={category.name}
                  neutral
                  compact
                  onClick={() => openSearch(category.id)}
                />
              );
            })}
          </section>
        ) : (
          <div className="enter enter-3">
            <EmptyState message={t("home.emptyCategories")} />
          </div>
        )}

        <div className="enter enter-4">
          <PromoBanner
            layout="stack"
            accentTitle
            title={t("home.promo.title", { percent: formatPercent(promotion.discountPercent) })}
            subtitle={promotion.subtitle}
            imageUrl={mediaUrl(promotion.imageUrl)}
            action={
              <Button
                variant="accent"
                size="sm"
                iconEnd={<IconArrowLeft className="icon-sm" aria-hidden="true" />}
                onClick={() => navigate("/profile/offers")}
              >
                {t("home.promo.action")}
              </Button>
            }
          />
        </div>

        {loaded ? bestGroups.slice(0, 2).map((group) => (
          <DiscoverySection
            key={group.category.id}
            title={t("home.bestInCategory", { category: group.category.name })}
            imageUrl={group.category.imageUrl ?? categoryImageUrl(group.category.icon)}
            items={group.items}
            {...carouselProps}
          />
        )) : null}

        <section className="enter enter-5 flex flex-col gap-3">
          <SectionHeader
            title={t("home.nearby")}
            icon={IconMapPin}
            actionLabel={t("common.viewAll")}
            onAction={() => openSearch()}
          />
          {nearbyBusinesses.length > 0 ? (
            <Carousel
              items={nearbyBusinesses}
              getKey={(item) => item.id}
              itemClassName="w-40"
              renderItem={(item) => (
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
                    if (item.hasDetail) onOpenBusiness(item.id);
                  }}
                  sharedCover={item.id === detailBusinessId}
                />
              )}
            />
          ) : (
            <EmptyState message={t("home.emptyNearby")} />
          )}
        </section>

        {discovery.error ? (
          <ErrorState message={t("common.error")} retryLabel={t("common.retry")} onRetry={discovery.reload} />
        ) : discovery.loading ? (
          <Skeleton className="h-40 w-full rounded-lg" />
        ) : (
          <>
            <DiscoverySection title={t("home.overallBest")} icon={IconStar} items={overallBest} {...carouselProps} />
            <div className="enter enter-5">
              <PromoBanner
                layout="inline"
                title={t("home.nearbyBannerTitle")}
                subtitle={t("home.nearbyBannerSubtitle")}
                icon={<IconMapPin className="icon-lg text-accent-bright" aria-hidden="true" />}
                action={
                  <Button
                    variant="promo"
                    size="sm"
                    iconEnd={<IconArrowLeft className="icon-sm" aria-hidden="true" />}
                    onClick={() => openSearch()}
                  >
                    {t("home.nearbyBannerAction")}
                  </Button>
                }
              />
            </div>
            {bestGroups.slice(2).map((group) => (
              <DiscoverySection
                key={group.category.id}
                title={t("home.bestInCategory", { category: group.category.name })}
                imageUrl={group.category.imageUrl ?? categoryImageUrl(group.category.icon)}
                items={group.items}
                {...carouselProps}
              />
            ))}
            <DiscoverySection title={t("home.recentlyViewed")} icon={IconHistory} items={discovery.recentlyViewed} {...carouselProps} />
            <DiscoverySection title={t("home.recentlyBooked")} icon={IconClock} items={discovery.recentlyBooked} {...carouselProps} />
          </>
        )}

        <NearestBusinessMap key={session.cityId} cityId={session.cityId} onOpenBusiness={onOpenBusiness} />
      </main>
    </>
  );
}
