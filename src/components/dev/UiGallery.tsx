import {
  IconArrowLeft,
  IconArrowRight,
  IconBell,
  IconBriefcaseFilled,
  IconCalendarCheck,
  IconCalendarEvent,
  IconCalendarEventFilled,
  IconCheck,
  IconChevronDown,
  IconClock,
  IconCoffee,
  IconCreditCard,
  IconCreditCardFilled,
  IconCrown,
  IconHeart,
  IconHeartFilled,
  IconHome,
  IconHomeFilled,
  IconMapPin,
  IconMoon,
  IconParking,
  IconSearch,
  IconShare,
  IconSun,
  IconUser,
  IconUserFilled,
  IconUsers,
  IconWifi,
  IconX,
} from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import ariaCover from "@/assets/media/businesses/aria-cover.jpg";
import maryamAvatar from "@/assets/media/customers/maryam.jpg";
import calendarIllustration from "@/assets/media/illustrations/calendar.webp";
import hairService from "@/assets/media/services/hair.jpg";
import beautyPromo from "@/assets/media/promotions/beauty.webp";
import { AmenityTile } from "@/components/base/AmenityTile";
import { BottomNav, type NavItem } from "@/components/base/BottomNav";
import { BottomSheet } from "@/components/base/BottomSheet";
import { BrandMark } from "@/components/base/BrandMark";
import { BusinessCard } from "@/components/base/BusinessCard";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { CategoryTile } from "@/components/base/CategoryTile";
import { Chip } from "@/components/base/Chip";
import { CloudBackdrop } from "@/components/base/CloudBackdrop";
import { DatePicker } from "@/components/base/DatePicker";
import { Dialog } from "@/components/base/Dialog";
import { EmptyState } from "@/components/base/EmptyState";
import { ErrorState } from "@/components/base/ErrorState";
import { FavoriteButton } from "@/components/base/FavoriteButton";
import { IconButton } from "@/components/base/IconButton";
import { Input } from "@/components/base/Input";
import { ListRow } from "@/components/base/ListRow";
import { Logo } from "@/components/base/Logo";
import { NoResults } from "@/components/base/NoResults";
import { Photo } from "@/components/base/Photo";
import { PricePill } from "@/components/base/PricePill";
import { PromoBanner } from "@/components/base/PromoBanner";
import { Rating } from "@/components/base/Rating";
import { SearchField } from "@/components/base/SearchField";
import { Select, type SelectOption } from "@/components/base/Select";
import { SectionHeader } from "@/components/base/SectionHeader";
import { Skeleton } from "@/components/base/Skeleton";
import { Sparkline } from "@/components/base/Sparkline";
import { StatTile } from "@/components/base/StatTile";
import { StatusBadge, type StatusTone } from "@/components/base/StatusBadge";
import { Tabs, type TabItem } from "@/components/base/Tabs";
import { Thumb } from "@/components/base/Thumb";
import { TimeSlotGrid, type TimeSlot } from "@/components/base/TimeSlotGrid";
import { ToastProvider, useToast } from "@/components/base/Toast";
import { t, type MessageKey } from "@/i18n";
import { formatDecimal, formatNumber, formatPercent, formatTime } from "@/lib/format";
import type { Theme } from "@/lib/useTheme";
import { scenarioNow } from "@/mocks/scenario";

const provinceOptions: SelectOption[] = [
  { value: "tehran", label: t("devUi.provinceTehran") },
  { value: "isfahan", label: t("devUi.provinceIsfahan") },
  { value: "fars", label: t("devUi.provinceFars") },
  { value: "qom", label: t("devUi.provinceQom"), disabled: true },
];
const cityOptions: SelectOption[] = [
  { value: "tehran", label: t("devUi.cityTehran") },
  { value: "shiraz", label: t("devUi.cityShiraz") },
  { value: "isfahan", label: t("devUi.cityIsfahan") },
];
const neighborhoodOptions: SelectOption[] = [
  { value: "central", label: t("devUi.neighborhoodCentral") },
  { value: "north", label: t("devUi.neighborhoodNorth") },
  { value: "south", label: t("devUi.neighborhoodSouth") },
];
const slotOptions: TimeSlot[] = [
  { id: "morning", label: formatTime("2025-12-10T10:30:00+03:30") },
  { id: "noon", label: formatTime("2025-12-10T12:00:00+03:30"), disabled: true },
  { id: "afternoon", label: formatTime("2025-12-10T13:30:00+03:30") },
  { id: "evening", label: formatTime("2025-12-10T16:00:00+03:30") },
];
const galleryMinDate = scenarioNow();
const galleryMaxDate = new Date(galleryMinDate.getTime() + 30 * 24 * 60 * 60 * 1000);
const toastMessages: Record<"success" | "info" | "danger", { title: MessageKey; description: MessageKey }> = {
  success: { title: "devUi.toastSuccess", description: "devUi.toastSuccessDescription" },
  info: { title: "devUi.toastInfo", description: "devUi.toastInfoDescription" },
  danger: { title: "devUi.toastDanger", description: "devUi.toastDangerDescription" },
};
const galleryTabs: TabItem[] = [
  { id: "services", label: t("business.tabs.services") },
  { id: "reviews", label: t("business.tabs.reviews", { count: formatNumber(386) }) },
  { id: "info", label: t("business.tabs.info") },
];
const galleryNavItems: NavItem[] = [
  { id: "home", label: t("home.nav.home"), icon: IconHome, activeIcon: IconHomeFilled },
  { id: "search", label: t("home.nav.search"), icon: IconSearch },
  {
    id: "appointments",
    label: t("home.nav.appointments"),
    icon: IconCalendarEvent,
    activeIcon: IconCalendarEventFilled,
  },
  { id: "favorites", label: t("home.nav.favorites"), icon: IconHeart, activeIcon: IconHeartFilled },
  { id: "profile", label: t("home.nav.profile"), icon: IconUser, activeIcon: IconUserFilled },
];
const badgeExamples: { tone: StatusTone; labelKey: MessageKey; dot?: boolean }[] = [
  { tone: "success", labelKey: "manage.appointmentStatus.in_progress", dot: true },
  { tone: "info", labelKey: "manage.appointmentStatus.confirmed" },
  { tone: "danger", labelKey: "manage.appointmentStatus.cancelled", dot: true },
];
const amenityExamples = [
  { icon: IconCalendarCheck, labelKey: "business.amenities.online_booking" },
  { icon: IconCreditCard, labelKey: "business.amenities.card_payment" },
  { icon: IconCoffee, labelKey: "business.amenities.refreshments" },
  { icon: IconWifi, labelKey: "business.amenities.wifi" },
  { icon: IconParking, labelKey: "business.amenities.parking" },
] as const;

interface UiGalleryProps {
  theme: Theme;
  onToggleTheme: () => void;
  onBack: () => void;
}

/** Dev-only UI kit catalogue; never included in the API production build. */
export function UiGallery(props: UiGalleryProps) {
  return (
    <ToastProvider>
      <GalleryContent {...props} />
    </ToastProvider>
  );
}

function GallerySection({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3" aria-labelledby={id}>
      <h2 id={id} className="text-section text-text">
        {title}
      </h2>
      {description ? <p className="text-small text-text-muted">{description}</p> : null}
      {children}
    </section>
  );
}

function GalleryContent({ theme, onToggleTheme, onBack }: UiGalleryProps) {
  const { showToast } = useToast();
  const [inputValue, setInputValue] = useState("");
  const [province, setProvince] = useState("tehran");
  const [city, setCity] = useState("tehran");
  const [neighborhood, setNeighborhood] = useState("central");
  const [date, setDate] = useState<Date | null>(() => scenarioNow());
  const [errorDate, setErrorDate] = useState<Date | null>(null);
  const [slot, setSlot] = useState<string | null>("morning");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [tab, setTab] = useState("services");
  const [navId, setNavId] = useState("home");
  const [favorite, setFavorite] = useState(false);
  const [surfaceFavorite, setSurfaceFavorite] = useState(true);
  const [cardFavorite, setCardFavorite] = useState(false);
  const ThemeIcon = theme === "dark" ? IconSun : IconMoon;
  const notify = (tone: "success" | "info" | "danger") => {
    const message = toastMessages[tone];
    showToast({ title: t(message.title), description: t(message.description), tone });
  };

  return (
    <>
      <main className="flex flex-col gap-5 px-4 pb-nav pt-safe">
        <header className="flex items-center gap-2">
          <IconButton label={t("common.back")} onClick={onBack}>
            <IconArrowRight className="icon-lg" aria-hidden="true" />
          </IconButton>
          <h1 className="flex-1 text-title text-text">{t("devUi.title")}</h1>
          <IconButton
            label={t(theme === "dark" ? "preview.light" : "preview.dark")}
            onClick={onToggleTheme}
          >
            <ThemeIcon className="icon-lg" aria-hidden="true" />
          </IconButton>
        </header>
        <p className="text-body text-text-muted">{t("devUi.subtitle")}</p>

        <GallerySection
          id="dev-ui-foundation"
          title={t("devUi.foundation")}
          description={t("devUi.foundationDescription")}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Logo />
            <div className="flex items-center gap-2">
              <BrandMark />
              <BrandMark shape="circle" />
            </div>
          </div>
          <Rating>
            {t("common.ratingWithReviews", {
              rating: formatDecimal(4.9),
              count: formatNumber(386),
            })}
          </Rating>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="cta" iconEnd={<IconArrowLeft className="icon-sm" aria-hidden="true" />}>
              {t("devUi.buttonCta")}
            </Button>
            <Button variant="primary">{t("devUi.buttonPrimary")}</Button>
            <Button variant="soft">{t("devUi.buttonSoft")}</Button>
            <Button variant="accent">{t("devUi.buttonAccent")}</Button>
            <Button variant="promo">{t("devUi.buttonPromo")}</Button>
            <Button variant="soft" disabled>
              {t("devUi.disabled")}
            </Button>
            <Button variant="soft" size="sm">
              {t("devUi.smallButton")}
            </Button>
            <Button variant="soft" size="lg">
              {t("devUi.largeButton")}
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2 rounded-lg bg-scrim p-2">
            <IconButton label={t("common.notifications")} dot>
              <IconBell className="icon-lg" aria-hidden="true" />
            </IconButton>
            <IconButton label={t("common.share")} variant="scrim">
              <IconShare className="icon-lg" aria-hidden="true" />
            </IconButton>
            <IconButton label={t("common.share")} variant="scrim" onSurface size="sm">
              <IconShare className="icon-md" aria-hidden="true" />
            </IconButton>
          </div>
          <SearchField placeholder={t("home.searchPlaceholder")} />
          <div className="flex flex-wrap gap-2">
            <Chip
              icon={<IconMapPin className="icon-sm text-primary" aria-hidden="true" />}
              trailing={<IconChevronDown className="icon-sm" aria-hidden="true" />}
            >
              {t("home.city", { city: t("devUi.cityTehran") })}
            </Chip>
            <Chip tone="success" icon={<span className="size-2 rounded-full bg-success" />}>
              {t("business.open")}
            </Chip>
            <Chip>{t("business.closed")}</Chip>
          </div>
          <ul aria-label={t("home.categories")} className="grid grid-cols-4 gap-2">
            <li>
              <CategoryTile icon={IconBriefcaseFilled} label={t("manage.quick.services")} />
            </li>
            <li>
              <CategoryTile icon={IconCalendarEventFilled} label={t("manage.quick.schedule")} />
            </li>
            <li>
              <CategoryTile icon={IconUsers} label={t("manage.quick.staff")} tone="health" />
            </li>
            <li>
              <CategoryTile icon={IconCreditCardFilled} label={t("manage.quick.payments")} />
            </li>
          </ul>
          <SectionHeader title={t("home.nearby")} icon={IconMapPin} actionLabel={t("common.viewAll")} />
        </GallerySection>

        <GallerySection
          id="dev-ui-surfaces"
          title={t("devUi.surfaces")}
          description={t("devUi.surfacesDescription")}
        >
          <div className="grid grid-cols-2 gap-2">
            <Card radius="md" className="p-3">
              <p className="text-small text-text-muted">{t("devUi.cardMd")}</p>
            </Card>
            <Card radius="lg" className="p-3">
              <p className="text-small text-text-muted">{t("devUi.cardLg")}</p>
            </Card>
          </div>
          <Tabs label={t("business.tabs.label")} items={galleryTabs} value={tab} onChange={setTab} />
          <ListRow
            leading={<Thumb src={hairService} />}
            title={t("devUi.serviceName")}
            subtitle={
              <>
                <IconClock className="icon-sm" aria-hidden="true" />
                {t("common.minutes", { count: formatNumber(30) })}
              </>
            }
            trailing={<PricePill amount={250000} />}
          />
          <div className="flex flex-wrap gap-2">
            {badgeExamples.map(({ tone, labelKey, dot }) => (
              <StatusBadge key={labelKey} tone={tone} dot={dot}>
                {t(labelKey)}
              </StatusBadge>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-2">
            <StatTile
              icon={IconUsers}
              value={formatNumber(12)}
              label={t("manage.today.total")}
            />
            <StatTile
              icon={IconClock}
              tone="info"
              value={formatNumber(3)}
              label={t("manage.today.pending")}
            />
            <StatTile
              icon={IconCheck}
              tone="success"
              value={formatNumber(8)}
              label={t("manage.today.completed")}
            />
            <StatTile
              icon={IconX}
              tone="danger"
              value={formatNumber(1)}
              label={t("manage.today.cancelled")}
            />
          </div>
          <ul aria-label={t("business.amenitiesTitle")} className="grid grid-cols-5 gap-2">
            {amenityExamples.map(({ icon, labelKey }) => (
              <AmenityTile key={labelKey} icon={icon} label={t(labelKey)} />
            ))}
          </ul>
        </GallerySection>

        <GallerySection
          id="dev-ui-media"
          title={t("devUi.media")}
          description={t("devUi.mediaDescription")}
        >
          <div className="flex items-center gap-2">
            <Photo
              src={ariaCover}
              alt={t("devUi.photoAlt")}
              eager
              className="aspect-3/2 w-32 rounded-lg"
            />
            <Thumb src={maryamAvatar} size="sm" />
            <Thumb src={hairService} />
          </div>
          <div className="relative h-24 overflow-hidden rounded-lg">
            <Photo src={ariaCover} alt={t("devUi.photoAlt")} eager className="size-full" />
            <div className="absolute end-2 top-2 flex gap-2">
              <FavoriteButton active={favorite} onToggle={() => setFavorite((value) => !value)} size="sm" />
              <FavoriteButton
                active={surfaceFavorite}
                onToggle={() => setSurfaceFavorite((value) => !value)}
                size="sm"
                onSurface
              />
            </div>
          </div>
          <div className="mx-auto w-full max-w-56">
            <BusinessCard
              name={t("devUi.businessName")}
              imageUrl={ariaCover}
              logoUrl="/media/businesses/aria-logo.png"
              services={[t("devUi.serviceMakeup"), t("devUi.serviceNails"), t("devUi.serviceHaircut")]}
              isOpen
              rating={formatDecimal(4.9)}
              ratingLabel={t("common.ratingLabel", { rating: formatDecimal(4.9) })}
              distance={t("common.distance", { value: formatDecimal(1.6) })}
              favorite={cardFavorite}
              onToggleFavorite={() => setCardFavorite((value) => !value)}
              onOpen={() => notify("info")}
            />
          </div>
          <Card className="flex items-center gap-3 p-4">
            <div className="shrink-0">
              <p className="text-body text-text-muted">{t("manage.income.title")}</p>
              <p className="mt-1 text-body font-bold text-text">
                {t("common.price", { amount: formatNumber(1250000) })}
              </p>
            </div>
            <Sparkline
              series={[12, 18, 15, 24, 21, 30, 28]}
              label={t("manage.income.chart")}
              className="h-auto min-w-0 flex-1"
            />
          </Card>
          <div className="relative isolate flex min-h-36 items-center justify-center overflow-hidden rounded-lg border border-border bg-gradient-card">
            <CloudBackdrop />
            <img
              src={calendarIllustration}
              alt={t("devUi.calendarAlt")}
              className="relative h-28 w-auto"
            />
          </div>
        </GallerySection>

        <GallerySection
          id="dev-ui-promotions"
          title={t("devUi.promotions")}
          description={t("devUi.promotionsDescription")}
        >
          <PromoBanner
            layout="stack"
            accentTitle
            title={t("home.promo.title", { percent: formatPercent(20) })}
            subtitle={t("devUi.promoSubtitle")}
            imageUrl={beautyPromo}
            action={
              <Button
                variant="accent"
                size="sm"
                iconEnd={<IconArrowLeft className="icon-sm" aria-hidden="true" />}
              >
                {t("home.promo.action")}
              </Button>
            }
          />
          <PromoBanner
            layout="inline"
            title={t("manage.upgrade.title")}
            subtitle={t("manage.upgrade.subtitle")}
            icon={<IconCrown className="icon-lg text-accent-bright" aria-hidden="true" />}
            action={
              <Button
                variant="promo"
                size="sm"
                iconEnd={<IconArrowLeft className="icon-sm" aria-hidden="true" />}
              >
                {t("manage.upgrade.action")}
              </Button>
            }
          />
        </GallerySection>

        <GallerySection
          id="dev-ui-states"
          title={t("devUi.states")}
          description={t("devUi.statesDescription")}
        >
          <div aria-busy="true" aria-label={t("common.loading")} className="flex flex-col gap-2">
            <Skeleton className="h-20 w-full rounded-lg" />
            <Skeleton className="h-12 w-2/3 rounded-md" pulse />
          </div>
          <EmptyState
            message={t("devUi.empty")}
            action={
              <Button variant="soft" size="sm" onClick={() => notify("info")}>
                {t("devUi.emptyAction")}
              </Button>
            }
          />
          <NoResults query={t("devUi.query")} />
          <ErrorState
            message={t("devUi.error")}
            retryLabel={t("common.retry")}
            onRetry={() => notify("info")}
          />
        </GallerySection>

        <GallerySection
          id="dev-ui-forms"
          title={t("devUi.forms")}
          description={t("devUi.formsDescription")}
        >
          <Input
            label={t("devUi.inputLabel")}
            placeholder={t("devUi.inputPlaceholder")}
            helperText={t("devUi.inputHelper")}
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
          />
          <Input
            label={t("devUi.inputErrorLabel")}
            defaultValue={t("devUi.inputErrorValue")}
            error={t("devUi.inputError")}
          />
          <Input
            label={t("devUi.inputDisabledLabel")}
            defaultValue={t("devUi.inputDisabledValue")}
            disabled
          />
          <Select
            label={t("devUi.selectProvince")}
            options={provinceOptions}
            value={province}
            onChange={setProvince}
            helperText={t("devUi.selectHelper")}
          />
          <Select
            label={t("devUi.selectCity")}
            options={cityOptions}
            value={city}
            onChange={setCity}
            error={t("devUi.selectError")}
          />
          <Select
            label={t("devUi.selectNeighborhood")}
            options={neighborhoodOptions}
            value={neighborhood}
            onChange={setNeighborhood}
            disabled
          />
          <DatePicker
            label={t("devUi.dateLabel")}
            value={date}
            onChange={setDate}
            helperText={t("devUi.dateHelper")}
            clearable
          />
          <DatePicker
            label={t("devUi.dateErrorLabel")}
            value={errorDate}
            onChange={setErrorDate}
            error={t("devUi.dateError")}
          />
          <DatePicker
            label={t("devUi.dateDisabledLabel")}
            value={date}
            onChange={setDate}
            disabled
          />
          <DatePicker
            label={t("devUi.dateBoundsLabel")}
            value={date}
            onChange={setDate}
            minDate={galleryMinDate}
            maxDate={galleryMaxDate}
            helperText={t("devUi.dateBoundsHelper")}
          />
          <TimeSlotGrid
            label={t("devUi.slotsLabel")}
            slots={slotOptions}
            value={slot}
            onChange={setSlot}
            helperText={t("devUi.slotsHelper")}
          />
          <TimeSlotGrid
            label={t("devUi.slotsErrorLabel")}
            slots={slotOptions}
            value={slot}
            onChange={setSlot}
            error={t("devUi.slotsError")}
          />
          <TimeSlotGrid
            label={t("devUi.slotsDisabledLabel")}
            slots={slotOptions}
            value={slot}
            onChange={setSlot}
            disabled
          />
        </GallerySection>

        <GallerySection
          id="dev-ui-overlays"
          title={t("devUi.overlays")}
          description={t("devUi.overlaysDescription")}
        >
          <div className="grid grid-cols-2 gap-2">
            <Button variant="soft" onClick={() => setSheetOpen(true)}>
              {t("devUi.openSheet")}
            </Button>
            <Button variant="soft" onClick={() => setDialogOpen(true)}>
              {t("devUi.openDialog")}
            </Button>
          </div>
          <BottomSheet
            open={sheetOpen}
            onOpenChange={setSheetOpen}
            title={t("devUi.sheetTitle")}
            description={t("devUi.sheetDescription")}
          >
            <div className="flex flex-col gap-3">
              <Input label={t("devUi.sheetField")} defaultValue={t("devUi.sheetValue")} />
              <Button variant="primary" block onClick={() => setSheetOpen(false)}>
                {t("devUi.sheetAction")}
              </Button>
            </div>
          </BottomSheet>
          <Dialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            title={t("devUi.dialogTitle")}
            description={t("devUi.dialogDescription")}
          >
            <div className="flex flex-col gap-3">
              <p className="text-body text-text-muted">{t("devUi.dialogBody")}</p>
              <Button variant="primary" block onClick={() => setDialogOpen(false)}>
                {t("devUi.dialogAction")}
              </Button>
            </div>
          </Dialog>
        </GallerySection>

        <GallerySection
          id="dev-ui-feedback"
          title={t("devUi.feedback")}
          description={t("devUi.feedbackDescription")}
        >
          <div className="grid grid-cols-1 gap-2">
            <Button variant="soft" onClick={() => notify("success")}>
              {t("devUi.toastSuccess")}
            </Button>
            <Button variant="soft" onClick={() => notify("info")}>
              {t("devUi.toastInfo")}
            </Button>
            <Button variant="soft" onClick={() => notify("danger")}>
              {t("devUi.toastDanger")}
            </Button>
          </div>
        </GallerySection>
      </main>
      <BottomNav
        label={t("home.nav.label")}
        items={galleryNavItems}
        value={navId}
        onChange={setNavId}
      />
    </>
  );
}
