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
import { IconButton } from "@/components/base/IconButton";
import { Logo } from "@/components/base/Logo";
import { PromoBanner } from "@/components/base/PromoBanner";
import { SearchField } from "@/components/base/SearchField";
import { SectionHeader } from "@/components/base/SectionHeader";
import { home, type CategoryIcon } from "@/data";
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
  favorites: ReadonlySet<string>;
  onToggleFavorite: (businessId: string) => void;
  onOpenBusiness: (businessId: string) => void;
  /** The one business that has a page at this stage: its card photo grows into the cover. */
  detailBusinessId: string;
}

export function HomeScreen({ favorites, onToggleFavorite, onOpenBusiness, detailBusinessId }: HomeScreenProps) {
  // The nav changes its active item only; it opens no pages at this stage.
  const [navId, setNavId] = useState("home");
  const { city, categories, promotion, nearbyBusinesses, hasUnreadNotifications } = home;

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
                  onToggleFavorite={() => onToggleFavorite(item.id)}
                  onOpen={() => onOpenBusiness(item.id)}
                  sharedCover={item.id === detailBusinessId}
                />
              </li>
            ))}
          </ul>
        </section>
      </main>

      <BottomNav label={t("home.nav.label")} items={navItems} value={navId} onChange={setNavId} />
    </>
  );
}
