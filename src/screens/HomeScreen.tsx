import {
  IconArrowLeft,
  IconBarbell,
  IconCalendarEvent,
  IconCar,
  IconClock,
  IconGridDots,
  IconHeart,
  IconHistory,
  IconMapPin,
  IconNavigation,
  IconScissors,
  IconStar,
  type Icon,
} from "@tabler/icons-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import calendarIllustration from "@/assets/media/illustrations/calendar.png";
import noBusinessPhotoImage from "@/assets/media/illustrations/no-business-photo.webp";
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
import { Photo } from "@/components/base/Photo";
import { PromoBanner } from "@/components/base/PromoBanner";
import { SearchField } from "@/components/base/SearchField";
import { SectionHeader } from "@/components/base/SectionHeader";
import { Skeleton } from "@/components/base/Skeleton";
import { StatusBadge } from "@/components/base/StatusBadge";
import { useBusinessDetail } from "@/composables/useBusinessDetail";
import { useFavorites } from "@/composables/favorites";
import { useHomeData } from "@/composables/useHomeData";
import { useHomeDiscovery, type TodayFreeSlot } from "@/composables/useHomeDiscovery";
import { useNotifications } from "@/composables/useNotifications";
import { useSession } from "@/composables/session";
import type { Booking, BusinessSummary, CategoryIcon, Neighborhood } from "@/types/models";
import { t } from "@/i18n";
import { bookingItems } from "@/lib/booking";
import { categoryDefaultImageUrl } from "@/lib/categoryArtwork";
import { categoriesForHomeGrid } from "@/lib/categoryPresentation";
import { formatDecimal, formatNumber, formatPercent, formatTime } from "@/lib/format";
import { addDays, formatJalaliMonthName, formatJalaliWeekday, isSameDay, toJalali } from "@/lib/jalali";
import { topHomeCategoryIds } from "@/lib/homeActivity";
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
  actionLabel?: string;
  onAction?: (business: BusinessSummary) => void;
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

function BusinessCarousel({ items, favorites, toggle, onOpenBusiness, showDistance, neighborhoods, actionLabel, onAction }: BusinessCarouselProps) {
  return (
    <Carousel
      items={items}
      getKey={(item) => item.id}
      itemClassName="w-50"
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
          actionLabel={actionLabel}
          onAction={onAction ? () => onAction(item) : undefined}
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

function nextBookingStatusLabel(status: Booking["status"]): string {
  switch (status) {
    case "in_progress": return t("appointments.status.inProgress");
    case "confirmed": return t("appointments.status.confirmed");
    default: return t("appointments.status.confirmed");
  }
}

/** «نوبت بعدی شما»: only rendered when an active upcoming booking exists. */
function NextAppointmentSection({ booking }: { booking: Booking }) {
  const navigate = useNavigate();
  const detail = useBusinessDetail(booking.businessId);
  const destination = detail?.mapPin ?? detail?.addressText ?? detail?.address ?? booking.businessName;
  const startsAt = new Date(booking.startsAt);
  const jalali = toJalali(startsAt);
  const now = new Date();
  const relativeDay = isSameDay(startsAt, now)
    ? t("home.today")
    : isSameDay(startsAt, addDays(now, 1))
      ? t("home.tomorrow")
      : null;
  const services = bookingItems(booking).map((item) => item.serviceName).join(" · ") || booking.serviceName;

  return (
    <section aria-label={t("home.nextAppointment")} className="enter enter-4 flex flex-col gap-3">
      <SectionHeader title={t("home.nextAppointment")} icon={IconCalendarEvent} />
      <div className="flex flex-col gap-3 rounded-lg border border-primary/25 bg-gradient-card p-4 shadow-float">
        <div className="flex items-stretch gap-3">
          <div className="flex w-20 shrink-0 flex-col items-center justify-center gap-0.5 rounded-md bg-gradient-cta px-1 py-2 text-on-primary shadow-card">
            <span className="text-small leading-4">{formatJalaliWeekday(startsAt)}</span>
            <span className="text-2xl font-extrabold leading-7">{formatNumber(jalali.day)}</span>
            <span className="text-small leading-4">{formatJalaliMonthName(startsAt)}</span>
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
            <div className="flex items-start justify-between gap-2">
              <p className="min-w-0 text-section font-bold text-text">{booking.businessName}</p>
              <StatusBadge tone={booking.status === "in_progress" ? "info" : "success"}>
                {nextBookingStatusLabel(booking.status)}
              </StatusBadge>
            </div>
            {services ? <p className="truncate text-body text-text-muted">{services}</p> : null}
            <p className="flex flex-wrap items-center gap-1 text-body text-text-muted">
              <IconClock className="icon-sm" aria-hidden="true" />
              {formatTime(booking.startsAt)}
              {relativeDay ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-bold text-primary">{relativeDay}</span>
                </>
              ) : null}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="soft" block onClick={() => navigate("/appointments")}>{t("common.viewDetails")}</Button>
          <Button
            block
            iconStart={<IconNavigation className="icon-md" aria-hidden="true" />}
            onClick={() => window.open(
              `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destination)}`,
              "_blank",
              "noopener,noreferrer",
            )}
          >
            {t("businessMode.directions")}
          </Button>
        </div>
      </div>
    </section>
  );
}

/** «همین امروز وقت خالی دارن!»: engine-computed first free slot today per business. */
function TodayFreeSection({ items, onBook }: { items: TodayFreeSlot[]; onBook: (item: TodayFreeSlot) => void }) {
  if (items.length === 0) return null;
  return (
    <section aria-label={t("home.todayFree")} className="enter enter-5 flex flex-col gap-3">
      <SectionHeader title={t("home.todayFree")} icon={IconClock} />
      <Carousel
        items={items}
        getKey={(item) => item.business.id}
        itemClassName="w-55"
        renderItem={(item) => (
          <button
            type="button"
            onClick={() => onBook(item)}
            className="business-card-3d pressable flex h-full w-full flex-col overflow-hidden rounded-lg bg-gradient-card text-start"
          >
            <span className="relative business-card-photo block w-full">
              <Photo src={mediaUrl(item.business.coverUrl)} className="size-full" emptyImage={noBusinessPhotoImage} />
              <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-photo" />
              <span className="absolute bottom-2 inset-x-2 inline-flex items-center gap-1 rounded-full bg-scrim px-2 py-0.5 text-small font-bold text-on-primary">
                <IconClock className="icon-sm shrink-0" aria-hidden="true" />
                {t("home.freeTodayAt", { time: formatTime(item.startsAt) })}
              </span>
            </span>
            <span className="flex flex-1 flex-col gap-1 p-3">
              <span className="truncate text-body font-bold text-text">{item.business.name}</span>
              <span className="line-clamp-2 text-small leading-5 text-text-muted">
                {(item.business.serviceNames ?? []).join(t("common.listSeparator"))}
              </span>
            </span>
          </button>
        )}
      />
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
  const openBooking = (businessId: string, serviceId?: string) => {
    const params = new URLSearchParams({ booking: "1" });
    if (serviceId) params.set("service", serviceId);
    navigate(`/business/${encodeURIComponent(businessId)}?${params.toString()}`);
  };
  // Only two "best in category" rows: the user's most-visited/booked
  // categories, otherwise the first two in admin order.
  const bestCategoryIds = topHomeCategoryIds(categories, discovery.businesses, discovery.viewedIds, discovery.bookings);
  const bestGroups = bestCategoryIds
    .map((categoryId) => categories.find((category) => category.id === categoryId))
    .filter((category): category is NonNullable<typeof category> => Boolean(category))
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
            <h1 className="font-pinar font-bold text-display-hero text-text">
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
              width={720}
              height={520}
              className="animate-float relative h-auto w-40 xs:w-44"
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
          <section aria-label={t("home.categories")} className="enter enter-3 relative grid grid-cols-5 gap-x-2 gap-y-3">
            <span aria-hidden="true" className="category-glow category-glow-violet absolute -top-8 start-0 size-52" />
            <span aria-hidden="true" className="category-glow category-glow-orange absolute -bottom-10 end-0 size-60" />
            {categoriesForHomeGrid(categories).map((category) => {
              const TileIcon = categoryIcons[category.icon];
              return (
                <CategoryTile
                  key={category.id}
                  icon={TileIcon}
                  imageUrl={category.imageUrl ?? categoryDefaultImageUrl(category.id, category.icon)}
                  label={category.name}
                  neutral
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

        {promotion ? <div className="enter enter-4">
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
        </div> : null}

        {discovery.nextBooking ? <NextAppointmentSection booking={discovery.nextBooking} /> : null}

        <TodayFreeSection
          items={discovery.todayFree}
          onBook={(item) => openBooking(item.business.id, item.serviceId)}
        />

        {loaded && discovery.rebookBusinesses.length > 0 ? (
          <DiscoverySection
            title={t("home.rebookTitle")}
            icon={IconHistory}
            items={discovery.rebookBusinesses}
            {...carouselProps}
            actionLabel={t("home.rebookAction")}
            onAction={(business) => openBooking(business.id)}
          />
        ) : null}

        {loaded ? bestGroups.map((group) => (
          <DiscoverySection
            key={group.category.id}
            title={t("home.bestInCategory", { category: group.category.name })}
            imageUrl={group.category.imageUrl ?? categoryDefaultImageUrl(group.category.id, group.category.icon)}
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
              itemClassName="w-50"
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
            <DiscoverySection title={t("home.recentlyViewed")} icon={IconHistory} items={discovery.recentlyViewed} {...carouselProps} />
          </>
        )}

        <NearestBusinessMap key={session.cityId} cityId={session.cityId} onOpenBusiness={onOpenBusiness} />
      </main>
    </>
  );
}
