import {
  IconArrowLeft,
  IconBarbellFilled,
  IconBell,
  IconCalendarEvent,
  IconCalendarEventFilled,
  IconCarFilled,
  IconChevronDown,
  IconHeart,
  IconHeartFilled,
  IconHome,
  IconHomeFilled,
  IconLayoutGridFilled,
  IconMapPin,
  IconScissors,
  IconSearch,
  IconUser,
  IconUserFilled,
  type Icon,
} from "@tabler/icons-react";
import { useState } from "react";
import calendarIllustration from "@/assets/media/illustrations/calendar.webp";
import { BottomNav, type NavItem } from "@/components/base/BottomNav";
import { BusinessCard } from "@/components/base/BusinessCard";
import { Button } from "@/components/base/Button";
import { CategoryTile } from "@/components/base/CategoryTile";
import { Chip } from "@/components/base/Chip";
import { CloudBackdrop } from "@/components/base/CloudBackdrop";
import { EmptyState } from "@/components/base/EmptyState";
import { IconButton } from "@/components/base/IconButton";
import { Logo } from "@/components/base/Logo";
import { PromoBanner } from "@/components/base/PromoBanner";
import { SearchField } from "@/components/base/SearchField";
import { SectionHeader } from "@/components/base/SectionHeader";
import { useFavorites } from "@/composables/favorites";
import { useHomeData } from "@/composables/useHomeData";
import type { CategoryIcon } from "@/types/models";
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

const navItems: NavItem[] = [
  { id: "home", label: t("home.nav.home"), icon: IconHome, activeIcon: IconHomeFilled },
  { id: "search", label: t("home.nav.search"), icon: IconSearch },
  { id: "appointments", label: t("home.nav.appointments"), icon: IconCalendarEvent, activeIcon: IconCalendarEventFilled },
  { id: "favorites", label: t("home.nav.favorites"), icon: IconHeart, activeIcon: IconHeartFilled },
  { id: "profile", label: t("home.nav.profile"), icon: IconUser, activeIcon: IconUserFilled },
];

interface HomeScreenProps {
  onOpenBusiness: (businessId: string) => void;
}

export function HomeScreen({ onOpenBusiness }: HomeScreenProps) {
  // The nav changes its active item only; it opens no pages at this stage.
  const [navId, setNavId] = useState("home");
  const { favorites, toggle } = useFavorites();
  const { city, categories, promotion, nearbyBusinesses, hasUnreadNotifications } = useHomeData();
  // The card photo grows into the cover only for businesses with a detail route.
  const detailBusinessId = nearbyBusinesses.find((item) => item.hasDetail)?.id;

  return (
    <>
      <main className="flex flex-col gap-5 px-4 pb-nav pt-safe">
        <header className="enter enter-0 relative z-10 flex items-center">
          <div className="flex flex-1 justify-start">
            <IconButton label={t("common.notifications")} dot={hasUnreadNotifications} className="-ms-2.5">
              <IconBell className="icon-lg" aria-hidden="true" />
            </IconButton>
          </div>
          <Logo />
          <div className="flex flex-1 justify-end">
            <Chip
              aria-label={t("home.city", { city: city.name })}
              icon={<IconMapPin className="icon-sm text-primary" aria-hidden="true" />}
              trailing={<IconChevronDown className="icon-sm" aria-hidden="true" />}
            >
              {city.name}
            </Chip>
          </div>
        </header>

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
          <SearchField placeholder={t("home.searchPlaceholder")} />
        </div>

        {categories.length > 0 ? (
          <ul aria-label={t("home.categories")} className="enter enter-3 grid grid-cols-5 gap-2">
            {categories.map((category) => (
              <li key={category.id}>
                <CategoryTile
                  icon={categoryIcons[category.icon]}
                  label={category.name}
                  tone={category.icon === "heart" ? "health" : "violet"}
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
              <Button variant="accent" size="sm" iconEnd={<IconArrowLeft className="icon-sm" aria-hidden="true" />}>
                {t("home.promo.action")}
              </Button>
            }
          />
        </div>

        <section className="enter enter-5 flex flex-col gap-3">
          <SectionHeader title={t("home.nearby")} icon={IconMapPin} actionLabel={t("common.viewAll")} />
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
      </main>

      <BottomNav label={t("home.nav.label")} items={navItems} value={navId} onChange={setNavId} />
    </>
  );
}
