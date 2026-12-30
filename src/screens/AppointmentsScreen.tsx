import { IconCalendarEvent, IconClock, IconStarFilled } from "@tabler/icons-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { DatePicker } from "@/components/base/DatePicker";
import { Dialog } from "@/components/base/Dialog";
import { EmptyState } from "@/components/base/EmptyState";
import appointmentsEmptyImage from "@/assets/media/empty-state/appointments.png";
import { ErrorState } from "@/components/base/ErrorState";
import { PageHeader } from "@/components/profile/PageHeader";
import { Pagination } from "@/components/base/Pagination";
import { Rating } from "@/components/base/Rating";
import { Select } from "@/components/base/Select";
import { Tabs } from "@/components/base/Tabs";
import { Skeleton } from "@/components/base/Skeleton";
import { StatusBadge } from "@/components/base/StatusBadge";
import { Thumb } from "@/components/base/Thumb";
import { ReviewForm } from "@/components/reviews/ReviewForm";
import { useAppointments } from "@/composables/useAppointments";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { formatDecimal, formatNumber, formatTime } from "@/lib/format";
import { formatJalaliFullDate } from "@/lib/jalali";
import { filterAppointments, type AppointmentDatePreset } from "@/lib/appointmentFilters";
import { APPOINTMENTS_DISCOVERY_LIMIT } from "@/lib/discoveryLimits";
import { bookingDurationMinutes, bookingItems, tehranDayKey } from "@/lib/booking";
import { canCustomerCancel, showVenueBalance } from "@/lib/bookingOperations";
import { mediaUrl } from "@/lib/media";
import { bookingService, discoveryService } from "@/services";
import type { Booking, Category, ProfileReview } from "@/types/models";

const PAGE_SIZE = 5;

function statusLabel(status: Booking["status"]): string {
  switch (status) {
    case "checkout": return t("appointments.status.checkout");
    case "confirmed": return t("appointments.status.confirmed");
    case "in_progress": return t("appointments.status.inProgress");
    case "completed": return t("appointments.status.completed");
    case "cancelled": return t("appointments.status.cancelled");
    case "no_show": return t("appointments.status.noShow");
  }
}

function statusTone(status: Booking["status"]): "success" | "info" | "danger" {
  if (status === "cancelled" || status === "no_show") return "danger";
  if (status === "completed" || status === "confirmed") return "success";
  return "info";
}

export function AppointmentsScreen() {
  const { bookings, reviews, loading, error, reload } = useAppointments();
  const { session } = useSession();
  const navigate = useNavigate();
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [reviewTarget, setReviewTarget] = useState<Booking | null>(null);
  const [viewedReview, setViewedReview] = useState<ProfileReview | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [preset, setPreset] = useState<AppointmentDatePreset>("all");
  const [exactDay, setExactDay] = useState<Date | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryByBusiness, setCategoryByBusiness] = useState<Map<string, string | undefined>>(new Map());
  const reviewByBooking = new Map(
    reviews.filter((review) => review.bookingId).map((review) => [review.bookingId!, review]),
  );
  const now = new Date();

  useEffect(() => {
    let active = true;
    Promise.resolve(discoveryService.search({ cityId: session.cityId, limit: APPOINTMENTS_DISCOVERY_LIMIT }))
      .then((result) => {
        if (!active) return;
        setCategories(result.categories.filter((category) => category.id !== "all"));
        setCategoryByBusiness(new Map(result.businesses.map((business) => [business.id, business.categoryId])));
      })
      .catch(() => { if (active) setCategories([]); });
    return () => { active = false; };
  }, [session.cityId]);

  const presentCategories = useMemo(() => {
    const present = new Set(bookings.map((booking) => categoryByBusiness.get(booking.businessId)).filter(Boolean));
    return categories.filter((category) => present.has(category.id));
  }, [bookings, categories, categoryByBusiness]);

  const filtered = useMemo(() => filterAppointments(
    bookings,
    { preset, dayKey: exactDay ? tehranDayKey(exactDay) : null, categoryId },
    categoryByBusiness,
    now,
  ), [bookings, preset, exactDay, categoryId, categoryByBusiness]); // eslint-disable-line react-hooks/exhaustive-deps
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pagedBookings = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const clearFilters = () => { setPreset("all"); setExactDay(null); setCategoryId(null); setPage(1); };

  const cancel = async () => {
    if (!cancelTarget) return;
    setBusyId(cancelTarget.id);
    setActionError(null);
    try {
      const result = await bookingService.cancel(cancelTarget.id, "customer");
      setNotice(t("appointments.cancelledWithRefund", { amount: formatNumber(result.refundedAmount) }));
      setCancelTarget(null);
      reload();
    } catch {
      setActionError(t("appointments.actionError"));
    } finally {
      setBusyId(null);
    }
  };

  const pay = async (booking: Booking) => {
    setBusyId(booking.id);
    setActionError(null);
    try {
      const result = await bookingService.pay(booking.id);
      setNotice(result.booking.status === "confirmed"
        ? t("appointments.paymentSucceeded")
        : t("appointments.paymentFailed"));
      reload();
    } catch {
      setActionError(t("appointments.actionError"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <main className="flex flex-col gap-4 px-4 pb-nav">
        <PageHeader title={t("appointments.title")} />
        {notice && <p role="status" className="text-body text-success">{notice}</p>}
        {actionError && <p role="alert" className="text-body text-danger">{actionError}</p>}
        {loading ? (
          <div aria-busy="true" aria-label={t("common.loading")} className="grid gap-3">
            <Skeleton className="h-40 w-full rounded-lg" />
            <Skeleton className="h-40 w-full rounded-lg" />
          </div>
        ) : error ? (
          <ErrorState message={t("common.error")} retryLabel={t("common.retry")} onRetry={reload} />
        ) : bookings.length === 0 ? (
          <EmptyState
            bare
            image={appointmentsEmptyImage}
            message={t("appointments.empty")}
            action={<Button block onClick={() => navigate("/")}>{t("appointments.emptyFirstBooking")}</Button>}
          />
        ) : (
          <>
          <section aria-label={t("appointments.dateFilter")} className="grid gap-3">
            <Tabs
              label={t("appointments.dateFilter")}
              items={[
                { id: "all", label: t("appointments.allDates") },
                { id: "past", label: t("appointments.past") },
                { id: "today", label: t("appointments.today") },
                { id: "upcoming", label: t("appointments.upcoming") },
              ]}
              value={preset}
              onChange={(id) => { setPreset(id as AppointmentDatePreset); setPage(1); }}
            />
            <div className="flex items-end gap-3">
              <DatePicker
                className="flex-1"
                presentation="modal"
                label={t("appointments.dateFilter")}
                value={exactDay}
                placeholder={t("appointments.exactDayPlaceholder")}
                clearable
                onChange={(date) => { setExactDay(date); setPage(1); }}
              />
              <div className="min-w-0 flex-1">
                <Select
                  label={t("appointments.categoryFilter")}
                  options={[
                    { value: "all", label: t("search.allCategories") },
                    ...presentCategories.map((category) => ({ value: category.id, label: category.name })),
                  ]}
                  value={categoryId ?? "all"}
                  onChange={(value) => { setCategoryId(value === "all" ? null : value); setPage(1); }}
                />
              </div>
            </div>
          </section>
          {filtered.length === 0 ? (
            <EmptyState
              message={t("appointments.noFiltered")}
              action={<Button variant="soft" size="sm" onClick={clearFilters}>{t("appointments.clearFilters")}</Button>}
            />
          ) : (
          <>
          <ul className="grid gap-3">
            {pagedBookings.map((booking) => (
              <li key={booking.id}>
                <Card className="flex flex-col gap-3 p-4">
                  <div className="flex items-center gap-3">
                    {booking.businessCoverUrl ? (
                      <Link to={`/business/${booking.businessId}`} aria-label={booking.businessName}>
                        <Thumb src={mediaUrl(booking.businessCoverUrl)} size="sm" />
                      </Link>
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <Link to={`/business/${booking.businessId}`} className="font-bold text-text">
                        {booking.businessName ?? booking.businessId}
                      </Link>
                      <p className="text-small text-text-muted">
                        {bookingItems(booking).map((item) => item.serviceName).join(" · ") || booking.serviceName}
                      </p>
                    </div>
                    <StatusBadge tone={statusTone(booking.status)}>{statusLabel(booking.status)}</StatusBadge>
                  </div>
                  <div className="flex flex-wrap gap-3 text-small text-text-muted">
                    <span className="flex items-center gap-1">
                      <IconCalendarEvent className="icon-sm" aria-hidden="true" />
                      {formatJalaliFullDate(new Date(booking.startsAt))}
                    </span>
                    <span className="flex items-center gap-1">
                      <IconClock className="icon-sm" aria-hidden="true" />
                      {formatTime(booking.startsAt)}
                      {bookingItems(booking).length > 1 ? (
                        <>
                          {" · "}
                          {t("common.minutes", { count: formatNumber(bookingDurationMinutes(booking)) })}
                        </>
                      ) : null}
                    </span>
                  </div>
                  {showVenueBalance(booking) ? (
                    <p className="text-small text-text">
                      {t("appointments.balance", { amount: formatNumber(booking.balanceDueAtBusiness) })}
                    </p>
                  ) : null}
                  {booking.status === "checkout" && (
                    <Button size="sm" block disabled={busyId === booking.id} onClick={() => pay(booking)}>
                      {busyId === booking.id ? t("common.loading") : t("appointments.payDeposit")}
                    </Button>
                  )}
                  {(booking.status === "confirmed" || booking.status === "in_progress")
                    && canCustomerCancel(booking, now) ? (
                    <Button variant="soft" size="sm" onClick={() => setCancelTarget(booking)}>
                      {t("appointments.cancel")}
                    </Button>
                  ) : null}
                  {booking.status === "completed" && (
                    reviewByBooking.has(booking.id) ? (
                      <Button
                        variant="soft"
                        size="sm"
                        iconStart={<IconStarFilled className="icon-sm text-rating" aria-hidden="true" />}
                        onClick={() => setViewedReview(reviewByBooking.get(booking.id) ?? null)}
                      >
                        {t("appointments.viewReview")}
                      </Button>
                    ) : (
                      <Button variant="soft" size="sm" onClick={() => setReviewTarget(booking)}>
                        {t("appointments.writeReview")}
                      </Button>
                    )
                  )}
                  {booking.status === "cancelled" && booking.refundedAmount != null && (
                    <p className="text-small text-text-muted">
                      {t("appointments.refunded", { amount: formatNumber(booking.refundedAmount) })}
                    </p>
                  )}
                </Card>
              </li>
            ))}
          </ul>
          <Pagination page={currentPage} pageCount={pageCount} onChange={setPage} />
          </>
          )}
          </>
        )}
        <Button variant="soft" onClick={() => navigate("/profile/reviews")}>{t("appointments.myReviews")}</Button>
      </main>

      <Dialog
        open={cancelTarget != null}
        onOpenChange={(open) => { if (!open) setCancelTarget(null); }}
        title={t("appointments.cancel")}
        description={cancelTarget ? t("appointments.cancelHint") : undefined}
      >
        <div className="flex gap-2">
          <Button variant="soft" onClick={() => setCancelTarget(null)}>{t("common.cancel")}</Button>
          <Button disabled={busyId === cancelTarget?.id} onClick={cancel}>{t("appointments.confirmCancel")}</Button>
        </div>
      </Dialog>
      <Dialog
        open={reviewTarget != null}
        onOpenChange={(open) => { if (!open) setReviewTarget(null); }}
        title={t("appointments.writeReview")}
        description={reviewTarget?.businessName}
      >
        {reviewTarget && (
          <ReviewForm
            businessId={reviewTarget.businessId}
            bookingId={reviewTarget.id}
            source="booking"
            onCreated={() => { setReviewTarget(null); reload(); }}
          />
        )}
      </Dialog>
      <Dialog
        open={viewedReview != null}
        onOpenChange={(open) => { if (!open) setViewedReview(null); }}
        title={t("appointments.yourReview")}
        description={viewedReview?.businessName}
      >
        {viewedReview && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <Rating>{formatDecimal(viewedReview.rating)}</Rating>
              <span className="text-small text-text-muted">
                {formatJalaliFullDate(new Date(viewedReview.createdAt))}
              </span>
            </div>
            <p className="text-body leading-7 text-text">{viewedReview.text}</p>
          </div>
        )}
      </Dialog>
    </>
  );
}
