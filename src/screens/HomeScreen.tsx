import {
  IconArrowLeft,
  IconBarbellFilled,
  IconCarFilled,
  IconClock,
  IconHeartFilled,
  IconHistory,
  IconLayoutGridFilled,
  IconMapPin,
  IconScissors,
  IconStarFilled,
  type Icon,
} from "@tabler/icons-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import calendarIllustration from "@/assets/media/illustrations/calendar.webp";
import { NearestBusinessMap } from "@/components/home/NearestBusinessMap";
import { BusinessCard } from "@/components/base/BusinessCard";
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
import type { CategoryIcon, BusinessSummary } from "@/types/models";
import { t } from "@/i18n";
import { formatDecimal, formatPercent } from "@/lib/format";
import { mediaUrl } from "@/lib/media";

const categoryIcons: Record<CategoryIcon, Icon> = {
  grid: IconLayoutGridFilled,
  barbell: IconBarbellFilled,
  scissors: IconScissors,
  heart: IconHeartFilled,
  car: IconCarFilled,
};

interface HomeScreenProps {
  onOpenBusiness: (businessId: string) => void;
}

interface BusinessCarouselProps {
  items: BusinessSummary[];
  favorites: ReadonlySet<string>;
  toggle: (businessId: string) => void;
  onOpenBusiness: (businessId: string) => void;
  showDistance: boolean;
}

function BusinessCarousel({ items, favorites, toggle, onOpenBusiness, showDistance }: BusinessCarouselProps) {
  return (
    <ul className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
      {items.map((item) => (
        <li key={item.id} className="w-40 shrink-0">
          <BusinessCard
            name={item.name}
            imageUrl={mediaUrl(item.coverUrl)}
            rating={formatDecimal(item.rating)}
            ratingLabel={t("common.ratingLabel", { rating: formatDecimal(item.rating) })}
            distance={showDistance
              ? t("common.distance", { value: formatDecimal(item.distanceKm) })
              : item.neighborhoodId ?? ""}
            favorite={favorites.has(item.id)}
            onToggleFavorite={() => toggle(item.id)}
            onOpen={() => { if (item.hasDetail) onOpenBusiness(item.id); }}
          />
        </li>
      ))}
    </ul>
  );
}

interface DiscoverySectionProps extends BusinessCarouselProps {
  title: string;
  icon: Icon;
}

function DiscoverySection({ title, icon, ...carouselProps }: DiscoverySectionProps) {
  if (carouselProps.items.length === 0) return null;
  return (
    <section className="enter enter-5 flex flex-col gap-3">
      <SectionHeader title={title} icon={icon} />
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
  const carouselProps = { favorites, toggle, onOpenBusiness, showDistance };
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

  return (
    <>
      <main className="flex flex-col gap-5 px-4 pb-nav">
        <PageHeader
          home
          className="enter enter-0"
          title={<Logo />}
          notificationDot={hasUnread}
        />

        {/* As in the reference: illustration on the right, headline hugging the left edge. */}
        <section className="enter enter-1 relative isolate flex flex-row-reverse items-center gap-2">
          <div className="min-w-0 flex-1 text-end">
            <h1 className="text-hero text-text">
              {t("home.hero.line1")}
              <br />
              <span className="text-accent">{t("home.hero.accent")}</span> {t("home.hero.rest")}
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
          <ul aria-label={t("home.categories")} className="enter enter-3 grid grid-cols-5 gap-2">
            {categories.map((category) => (
              <li key={category.id}>
                <CategoryTile
                  icon={categoryIcons[category.icon]}
                  label={category.name}
                  tone={category.icon === "heart" ? "health" : "violet"}
                  onClick={() => openSearch(category.id)}
                />
              </li>
            ))}
          </ul>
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

        {discovery.error ? (
          <ErrorState message={t("common.error")} retryLabel={t("common.retry")} onRetry={discovery.reload} />
        ) : discovery.loading ? (
          <Skeleton className="h-40 w-full rounded-lg" />
        ) : (
          <>
            {bestGroups.map((group) => (
              <DiscoverySection
                key={group.category.id}
                title={t("home.bestInCategory", { category: group.category.name })}
                icon={IconStarFilled}
                items={group.items}
                {...carouselProps}
              />
            ))}
            <DiscoverySection title={t("home.recentlyViewed")} icon={IconHistory} items={discovery.recentlyViewed} {...carouselProps} />
            <DiscoverySection title={t("home.recentlyBooked")} icon={IconClock} items={discovery.recentlyBooked} {...carouselProps} />
          </>
        )}

        <section className="enter enter-5 flex flex-col gap-3">
          <SectionHeader
            title={t("home.nearby")}
            icon={IconMapPin}
            actionLabel={t("common.viewAll")}
            onAction={() => openSearch()}
          />
          {nearbyBusinesses.length > 0 ? (
            <ul className="grid grid-cols-2 gap-3">
              {nearbyBusinesses.map((item) => (
                <li key={item.id}>
                  <BusinessCard
                    name={item.name}
                    imageUrl={mediaUrl(item.coverUrl)}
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
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState message={t("home.emptyNearby")} />
          )}
        </section>

        <NearestBusinessMap key={session.cityId} cityId={session.cityId} onOpenBusiness={onOpenBusiness} />
      </main>
    </>
  );
}
