import {
  IconArrowLeft,
  IconArrowRight,
  IconCalendarCheck,
  IconCalendarEvent,
  IconChevronLeft,
  IconCoffee,
  IconCreditCard,
  IconInfoCircle,
  IconLocation,
  IconMapPin,
  IconParking,
  IconPhoto,
  IconRosetteDiscountCheckFilled,
  IconShare,
  IconWifi,
  type Icon,
} from "@tabler/icons-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { BusinessInfo } from "@/components/business/BusinessInfo";
import { BusinessReviews } from "@/components/business/BusinessReviews";
import { BusinessServiceList } from "@/components/business/BusinessServiceList";
import { ShowcaseActions } from "@/components/business/ShowcaseActions";
import { BookingSheet, type BookingSheetStep } from "@/components/booking/BookingSheet";
import { ReviewForm } from "@/components/reviews/ReviewForm";
import { AmenityTile } from "@/components/base/AmenityTile";
import { BrandMark } from "@/components/base/BrandMark";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Chip } from "@/components/base/Chip";
import { EmptyState } from "@/components/base/EmptyState";
import { FavoriteButton } from "@/components/base/FavoriteButton";
import { IconButton } from "@/components/base/IconButton";
import { Photo } from "@/components/base/Photo";
import { Rating } from "@/components/base/Rating";
import { Tabs, type TabItem } from "@/components/base/Tabs";
import { useFavorites } from "@/composables/favorites";
import { useBusinessDetail } from "@/composables/useBusinessDetail";
import { useBusinessReviews } from "@/composables/useBusinessReviews";
import type { AmenityKey } from "@/types/models";
import { t } from "@/i18n";
import { bookingReturnTarget, emptyBookingDraft, readBookingDraft, writeBookingDraft, type BookingDraft } from "@/lib/bookingDraft";
import { formatDecimal, formatNumber } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { loginPath } from "@/lib/routes";
import { useScrolledPast } from "@/lib/useScrolledPast";
import { cn } from "@/utils/cn";

const amenityIcons: Record<AmenityKey, Icon> = {
  online_booking: IconCalendarCheck,
  card_payment: IconCreditCard,
  refreshments: IconCoffee,
  wifi: IconWifi,
  parking: IconParking,
};

interface BusinessScreenProps {
  id: string;
  onBack: () => void;
}

interface BookingHistoryState {
  bookingSheet?: boolean;
  sheetDepth?: number;
  step?: BookingSheetStep;
}

export function BusinessScreen({ id, onBack }: BusinessScreenProps) {
  const business = useBusinessDetail(id);
  const location = useLocation();
  const routerNavigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { favorites, toggle } = useFavorites();
  const [tab, setTab] = useState("services");
  const [reviewsRevision, setReviewsRevision] = useState(0);
  const reviews = useBusinessReviews(id, reviewsRevision);
  // Once the panel reaches the header, the header turns to glass and shows the name.
  const [sentinelRef, scrolled] = useScrolledPast<HTMLSpanElement>();
  const initialReturnPending = useRef(searchParams.get("booking") === "1");
  const [draft, setDraft] = useState<BookingDraft>(() =>
    searchParams.get("booking") === "1" ? readBookingDraft(id) ?? emptyBookingDraft() : emptyBookingDraft(),
  );
  const [sheetOpen, setSheetOpen] = useState(searchParams.get("booking") === "1");
  const [step, setStep] = useState<BookingSheetStep>("select");
  const draftRef = useRef(draft);
  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);
  const sheetDepth = useRef(0);
  const wasSheetOpen = useRef(sheetOpen);
  const handledLocationKey = useRef<string | null>(null);

  const updateDraft = useCallback((patch: Partial<BookingDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
  }, []);

  const sheetUrl = useCallback((nextStep: BookingSheetStep) => {
    const params = new URLSearchParams(location.search);
    params.set("booking", "1");
    params.set("sheet", "1");
    params.set("step", nextStep);
    return `${location.pathname}?${params.toString()}`;
  }, [location.pathname, location.search]);

  const pushSheet = useCallback((nextStep: BookingSheetStep, depth: number, replace = false) => {
    sheetDepth.current = depth;
    routerNavigate(sheetUrl(nextStep), {
      replace,
      state: { bookingSheet: true, sheetDepth: depth, step: nextStep } satisfies BookingHistoryState,
    });
  }, [routerNavigate, sheetUrl]);

  const openBooking = useCallback((serviceId?: string) => {
    const nextDraft = serviceId
      ? { ...emptyBookingDraft(), serviceIds: [serviceId] }
      : emptyBookingDraft();
    setDraft(nextDraft);
    writeBookingDraft(id, nextDraft);
    setStep("select");
    setSheetOpen(true);
    wasSheetOpen.current = true;
    pushSheet("select", 1);
  }, [id, pushSheet]);

  const requireLogin = useCallback(() => {
    writeBookingDraft(id, draftRef.current);
    routerNavigate(loginPath(bookingReturnTarget(id)));
  }, [id, routerNavigate]);

  const changeStep = useCallback((nextStep: BookingSheetStep) => {
    const depth = nextStep === "payment" ? 2 : sheetDepth.current || 1;
    setStep(nextStep);
    setSheetOpen(true);
    wasSheetOpen.current = true;
    // Confirmation replaces the current step; Back from a paid confirmation returns to selection.
    pushSheet(nextStep, depth, nextStep === "confirmed");
  }, [pushSheet]);

  const closeSheet = useCallback(() => {
    const state = location.state as BookingHistoryState | null;
    const depth = sheetDepth.current;
    if (depth > 0 && state?.bookingSheet) {
      routerNavigate(-depth);
      return;
    }
    setSheetOpen(false);
    wasSheetOpen.current = false;
    sheetDepth.current = 0;
    const params = new URLSearchParams(location.search);
    params.delete("booking");
    params.delete("sheet");
    params.delete("step");
    routerNavigate({ pathname: location.pathname, search: params.toString() ? `?${params.toString()}` : "" }, { replace: true });
  }, [location.pathname, location.search, location.state, routerNavigate]);

  // History state is the source of truth after the first return-to-booking navigation.
  useEffect(() => {
    if (handledLocationKey.current === location.key) return;
    handledLocationKey.current = location.key;
    const state = location.state as BookingHistoryState | null;
    const depth = state?.bookingSheet ? state.sheetDepth ?? 0 : 0;
    if (initialReturnPending.current && searchParams.get("booking") === "1" && depth === 0) {
      initialReturnPending.current = false;
      wasSheetOpen.current = true;
      void Promise.resolve().then(() => {
        setSheetOpen(true);
        setStep("select");
      });
      pushSheet("select", 1);
      return;
    }
    if (depth > 0) {
      initialReturnPending.current = false;
      sheetDepth.current = depth;
      wasSheetOpen.current = true;
      void Promise.resolve().then(() => {
        setSheetOpen(true);
        setStep(state?.step ?? "select");
      });
      return;
    }
    if (wasSheetOpen.current) {
      wasSheetOpen.current = false;
      sheetDepth.current = 0;
      void Promise.resolve().then(() => {
        setSheetOpen(false);
        setStep("select");
      });
      if (searchParams.get("booking") === "1") {
        const params = new URLSearchParams(location.search);
        params.delete("booking");
        params.delete("sheet");
        params.delete("step");
        routerNavigate({ pathname: location.pathname, search: params.toString() ? `?${params.toString()}` : "" }, { replace: true });
      }
    }
  }, [location, routerNavigate, searchParams, pushSheet]);

  useEffect(() => {
    if (sheetOpen || searchParams.get("booking") === "1") writeBookingDraft(id, draft);
  }, [draft, id, searchParams, sheetOpen]);

  if (!business) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center px-4 pb-nav pt-safe">
        <Card className="p-4 text-center">
          <p className="text-body text-text-muted">{t("business.notFound")}</p>
          <Button variant="soft" className="mt-3" onClick={onBack}>
            {t("common.back")}
          </Button>
        </Card>
      </main>
    );
  }

  const favorite = favorites.has(id);
  const showcase = business.mode === "showcase";
  const amenities = showcase
    ? business.amenities.filter((key) => key !== "online_booking" && key !== "card_payment")
    : business.amenities;
  const tabs: TabItem[] = [
    { id: "services", label: t("business.tabs.services") },
    { id: "reviews", label: t("business.tabs.reviews", { count: formatNumber(business.reviewCount) }) },
    { id: "info", label: t("business.tabs.info") },
  ];

  return (
    <>
      <header className="vt-header enter enter-0 fixed inset-x-0 top-0 z-30 mx-auto w-full max-w-app">
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-0 border-b border-border bg-glass shadow-float backdrop-blur-glass transition-motion",
            !scrolled && "opacity-0",
          )}
        />
        <div className="relative px-4 pb-2.5 pt-safe">
          <div className="relative flex items-center justify-between">
            <IconButton variant="scrim" onSurface={scrolled} label={t("common.back")} onClick={onBack}>
              <IconArrowRight className="icon-lg" aria-hidden="true" />
            </IconButton>
            <p
              aria-hidden={!scrolled}
              className="pointer-events-none absolute inset-x-28 inset-y-0 flex items-center justify-center"
            >
              <span
                className={cn(
                  "truncate text-section text-text transition-motion",
                  !scrolled && "translate-y-1 opacity-0",
                )}
              >
                {business.name}
              </span>
            </p>
            <div className="flex gap-2">
              <FavoriteButton active={favorite} onToggle={() => toggle(id)} onSurface={scrolled} />
              <IconButton variant="scrim" onSurface={scrolled} label={t("common.share")}>
                <IconShare className="icon-lg" aria-hidden="true" />
              </IconButton>
            </div>
          </div>
        </div>
      </header>

      <div className="vt-cover relative h-72 overflow-hidden">
        <Photo src={mediaUrl(business.gallery.coverUrl)} eager className="size-full" imageClassName="parallax" />
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-cover" />
        <span ref={sentinelRef} aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-26 h-px" />
        <span className="absolute bottom-12 end-4 inline-flex items-center gap-1.5 rounded-full bg-scrim px-3 py-1 text-small font-bold text-on-primary">
          <IconPhoto className="icon-sm" aria-hidden="true" />
          {t("business.imageCounter", {
            current: formatNumber(1),
            total: formatNumber(business.gallery.count),
          })}
        </span>
      </div>

      <main className="vt-panel relative -mt-8 flex flex-col gap-5 rounded-t-xl border-t border-border bg-bg bg-gradient-page px-4 pb-cta pt-5">
        <section className="enter enter-1 flex items-center gap-3">
          <BrandMark />
          <div className="min-w-0 flex-1">
            <h1 className="flex items-center gap-1.5 text-title text-text">
              {business.name}
              {business.isVerified && (
                <IconRosetteDiscountCheckFilled
                  className="icon-md text-primary"
                  role="img"
                  aria-label={t("common.verified")}
                />
              )}
            </h1>
            <Rating>
              {t("common.ratingWithReviews", {
                rating: formatDecimal(business.rating),
                count: formatNumber(business.reviewCount),
              })}
            </Rating>
            <p className="text-small text-text-muted">{business.category}</p>
          </div>
        </section>

        {/* Chips share the row; on very narrow screens the row scrolls instead of wrapping. */}
        <div className="enter enter-2 no-scrollbar -mx-4 -my-3 flex gap-1.5 overflow-x-auto px-4 py-3 xs:gap-2">
          <Chip className="grow" icon={<IconMapPin className="icon-sm text-primary" aria-hidden="true" />}>
            {business.address}
          </Chip>
          <Chip className="grow" icon={<IconLocation className="icon-sm text-primary" aria-hidden="true" />}>
            {t("common.distance", { value: formatDecimal(business.distanceKm) })}
          </Chip>
          {business.isOpen && (
            <Chip
              className="grow"
              tone="success"
              icon={<span className="size-2 rounded-full bg-success" />}
              trailing={<IconChevronLeft className="icon-sm hidden text-text-muted xs:block" aria-hidden="true" />}
            >
              {t("business.open")}
            </Chip>
          )}
        </div>

        <section className="enter enter-3 flex flex-col gap-3">
          <Tabs label={t("business.tabs.label")} items={tabs} value={tab} onChange={setTab} />
          <div className="flex flex-col gap-2">
            {tab === "services" && (
              <BusinessServiceList
                services={business.services}
                serviceCount={business.serviceCount}
                showcase={showcase}
                onSelectService={showcase ? undefined : (service) => openBooking(service.id)}
                onOpenBooking={showcase ? undefined : () => openBooking()}
              />
            )}
            {tab === "reviews" && <BusinessReviews reviews={reviews} />}
            {tab === "reviews" && showcase && (
              <Card className="flex flex-col gap-3 p-4">
                <h2 className="text-section text-text">{t("appointments.writeReview")}</h2>
                <ReviewForm
                  businessId={id}
                  source="manual_customer"
                  onCreated={() => setReviewsRevision((value) => value + 1)}
                />
              </Card>
            )}
            {tab === "info" && <BusinessInfo business={business} />}
          </div>
        </section>

        <Card className="enter enter-4 p-4">
          <h2 className="flex items-center gap-2 text-section text-text">
            <IconInfoCircle className="icon-md text-primary" aria-hidden="true" />
            {t("business.about")}
          </h2>
          {business.about ? (
            <p className="mt-1 text-pretty text-body text-text-muted">{business.about}</p>
          ) : (
            <EmptyState message={t("business.emptyAbout")} />
          )}
        </Card>

        {amenities.length > 0 ? (
          <ul aria-label={t("business.amenitiesTitle")} className="enter enter-5 grid grid-cols-5 gap-2">
            {amenities.map((key) => (
              <AmenityTile key={key} icon={amenityIcons[key]} label={t(`business.amenities.${key}`)} />
            ))}
          </ul>
        ) : (
          <div className="enter enter-5">
            <EmptyState message={t("business.emptyAmenities")} />
          </div>
        )}
      </main>

      {showcase ? (
        <div className="enter enter-6 pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-app bg-gradient-fade px-4 pb-safe pt-8">
          <ShowcaseActions
            phone={business.phone}
            destination={business.mapPin ?? business.addressText}
          />
        </div>
      ) : (
        <div className="enter enter-6 pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-app bg-gradient-fade px-4 pb-safe pt-8">
          <Button
            variant="cta"
            size="lg"
            block
            spread
            className="pointer-events-auto"
            iconStart={<IconCalendarEvent className="icon-lg" aria-hidden="true" />}
            iconEnd={<IconArrowLeft className="icon-lg" aria-hidden="true" />}
            onClick={() => openBooking()}
          >
            {t("business.book")}
          </Button>
        </div>
      )}

      {sheetOpen && !showcase ? (
        <BookingSheet
          businessId={id}
          business={business}
          open={sheetOpen}
          step={step}
          draft={draft}
          onDraftChange={updateDraft}
          onStepChange={changeStep}
          onClose={closeSheet}
          onRequireLogin={requireLogin}
        />
      ) : null}
    </>
  );
}
