import {
  IconArrowLeft,
  IconCalendarCheck,
  IconCalendarEvent,
  IconChevronLeft,
  IconCoffee,
  IconCreditCard,
  IconInfoCircle,
  IconLocation,
  IconMapPin,
  IconParking,
  IconShare,
  IconWifi,
  type Icon,
} from "@tabler/icons-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { BusinessGallery } from "@/components/business/BusinessGallery";
import { BusinessContactCard } from "@/components/business/BusinessContactCard";
import { BusinessInfo } from "@/components/business/BusinessInfo";
import { BusinessReviews } from "@/components/business/BusinessReviews";
import { BusinessServiceList } from "@/components/business/BusinessServiceList";
import { ShowcaseActions } from "@/components/business/ShowcaseActions";
import { BookingSheet, type BookingSheetStep } from "@/components/booking/BookingSheet";
import { ReviewForm } from "@/components/reviews/ReviewForm";
import { AmenityTile } from "@/components/base/AmenityTile";
import { Dialog } from "@/components/base/Dialog";
import { BrandMark } from "@/components/base/BrandMark";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Chip } from "@/components/base/Chip";
import { EmptyState } from "@/components/base/EmptyState";
import { FavoriteButton } from "@/components/base/FavoriteButton";
import { IconButton } from "@/components/base/IconButton";
import { PageHeader } from "@/components/base/PageHeader";
import { Rating } from "@/components/base/Rating";
import { Tabs, type TabItem } from "@/components/base/Tabs";
import { useFavorites } from "@/composables/favorites";
import { useSession } from "@/composables/session";
import { useAppointments } from "@/composables/useAppointments";
import { useBusinessDetail } from "@/composables/useBusinessDetail";
import { useBusinessReviews } from "@/composables/useBusinessReviews";
import type { AmenityKey } from "@/types/models";
import { t } from "@/i18n";
import { bookingReturnTarget, emptyBookingDraft, readBookingDraft, writeBookingDraft, type BookingDraft } from "@/lib/bookingDraft";
import { nextActiveBooking, recordBusinessView } from "@/lib/homeActivity";
import { formatDecimal, formatJalaliDayMonth, formatNumber, formatTime } from "@/lib/format";
import { addDays, isSameDay } from "@/lib/jalali";
import { loginPath } from "@/lib/routes";
import { businessSharePayload, shareBusiness } from "@/lib/share";
import { useScrolledPast } from "@/lib/useScrolledPast";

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
  const { session } = useSession();
  const businessExists = Boolean(business);
  const location = useLocation();
  const routerNavigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { favorites, toggle } = useFavorites();
  const [tab, setTab] = useState("services");
  const [reviewsRevision, setReviewsRevision] = useState(0);
  const [sharing, setSharing] = useState(false);
  const [shareMessage, setShareMessage] = useState("");
  const reviews = useBusinessReviews(id, reviewsRevision);
  // Once the panel reaches the header, the header turns to glass and shows the name.
  const [sentinelRef, scrolled] = useScrolledPast<HTMLSpanElement>();
  const initialReturnPending = useRef(searchParams.get("booking") === "1");
  const { bookings: myBookings, reviews: myReviews, reload: reloadAppointments } = useAppointments();
  const [reviewOpen, setReviewOpen] = useState(false);
  const [draft, setDraft] = useState<BookingDraft>(() => {
    const serviceId = searchParams.get("service");
    if (serviceId) return { ...emptyBookingDraft(), serviceIds: [serviceId] };
    return searchParams.get("booking") === "1" ? readBookingDraft(id) ?? emptyBookingDraft() : emptyBookingDraft();
  });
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

  useEffect(() => {
    if (businessExists) recordBusinessView(id, session.userId);
  }, [businessExists, id, session.userId]);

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
  const share = async () => {
    setSharing(true);
    setShareMessage("");
    const result = await shareBusiness(businessSharePayload(business));
    setShareMessage(result === "copied" ? t("common.shareCopied") : result === "error" ? t("common.shareError") : "");
    setSharing(false);
  };
  const showcase = business.mode === "showcase";
  // A booking review is tied to one of the customer's own completed bookings
  // for this business that has not been reviewed yet (enforced again server-side).
  const reviewedBookingIds = new Set(myReviews.map((review) => review.bookingId).filter(Boolean));
  const completedBookings = myBookings.filter((booking) => booking.businessId === id && booking.status === "completed");
  // The customer's earliest active upcoming booking with this business, if any.
  const now = new Date();
  const upcomingBookings = myBookings
    .filter((booking) => booking.businessId === id && (booking.status === "confirmed" || booking.status === "in_progress") && Date.parse(booking.startsAt) >= now.getTime())
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const upcomingBooking = nextActiveBooking(myBookings.filter((booking) => booking.businessId === id), now);
  const upcomingStartsAt = upcomingBooking ? new Date(upcomingBooking.startsAt) : null;
  const upcomingDayLabel = upcomingStartsAt
    ? isSameDay(upcomingStartsAt, now)
      ? t("home.today")
      : isSameDay(upcomingStartsAt, addDays(now, 1))
        ? t("home.tomorrow")
        : formatJalaliDayMonth(upcomingBooking!.startsAt)
    : null;
  const eligibleBooking = completedBookings.find((booking) => !reviewedBookingIds.has(booking.id));
  const manualReviewed = myReviews.some((review) => review.businessId === id && review.source === "manual_customer");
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
      <PageHeader
        overlay
        scrolled={scrolled}
        title={business.name}
        onBack={onBack}
        showNotifications={false}
        className="enter enter-0"
      />

      <div className="vt-cover relative h-72 overflow-hidden">
        <BusinessGallery gallery={business.gallery} name={business.name} eager imageClassName="parallax" />
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-cover" />
        <span ref={sentinelRef} aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-26 h-px" />
      </div>

      <main className="vt-panel relative -mt-8 flex flex-col gap-5 rounded-t-xl border-t border-border bg-bg bg-gradient-page px-4 pb-cta pt-5">
        <section className="enter enter-1 flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <BrandMark src={business.logoUrl} />
            <div className="min-w-0 flex-1">
              <h1 className="flex items-center gap-1.5 text-title text-text">{business.name}</h1>
              <Rating>
                {t("common.ratingWithReviews", {
                  rating: formatDecimal(business.rating),
                  count: formatNumber(business.reviewCount),
                })}
              </Rating>
              <p className="text-small text-text-muted">{business.category}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <FavoriteButton active={favorite} onToggle={() => toggle(id)} onSurface />
            <IconButton label={t("common.share")} onSurface disabled={sharing} onClick={() => void share()}>
              <IconShare className="icon-lg" aria-hidden="true" />
            </IconButton>
          </div>
        </section>
        {shareMessage ? <p role="status" className="enter enter-1 text-small text-text-muted">{shareMessage}</p> : null}

        {upcomingBooking ? (
          <button
            type="button"
            onClick={() => routerNavigate("/appointments")}
            className="enter enter-1 pressable flex items-center gap-3 rounded-lg border border-success/25 bg-success-bg p-3 text-start shadow-card"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-success text-on-primary">
              <IconCalendarEvent className="icon-lg" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-body font-bold text-text">{t("business.upcomingAppointment")}</span>
              <span className="block truncate text-small text-text-muted">
                {[
                  upcomingDayLabel,
                  formatTime(upcomingBooking.startsAt),
                  upcomingBooking.serviceName,
                  upcomingBookings.length > 1 ? t("business.upcomingMore", { count: formatNumber(upcomingBookings.length - 1) }) : null,
                ].filter(Boolean).join(" · ")}
              </span>
            </span>
            <IconChevronLeft className="icon-md shrink-0 text-text-muted" aria-hidden="true" />
          </button>
        ) : null}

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

        {!showcase ? <BusinessContactCard business={business} /> : null}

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
              manualReviewed ? (
                <p className="text-small text-text-muted">{t("appointments.reviewed")}</p>
              ) : (
                <Button variant="soft" block onClick={() => setReviewOpen(true)}>{t("appointments.writeReview")}</Button>
              )
            )}
            {tab === "reviews" && !showcase && (
              eligibleBooking || completedBookings.length === 0 ? (
                <Button variant="soft" block onClick={() => setReviewOpen(true)}>{t("appointments.writeReview")}</Button>
              ) : (
                <p className="text-small text-text-muted">{t("appointments.reviewed")}</p>
              )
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

      <Dialog
        open={reviewOpen}
        onOpenChange={setReviewOpen}
        title={t("appointments.writeReview")}
        description={business.name}
      >
        <ReviewForm
          businessId={id}
          bookingId={eligibleBooking?.id}
          source={showcase ? "manual_customer" : "booking"}
          onCreated={() => { setReviewsRevision((value) => value + 1); reloadAppointments(); }}
        />
      </Dialog>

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
