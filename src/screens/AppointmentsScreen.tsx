import { IconCalendarEvent, IconClock } from "@tabler/icons-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { Dialog } from "@/components/base/Dialog";
import { EmptyState } from "@/components/base/EmptyState";
import { ErrorState } from "@/components/base/ErrorState";
import { PageHeader } from "@/components/profile/PageHeader";
import { Skeleton } from "@/components/base/Skeleton";
import { StatusBadge } from "@/components/base/StatusBadge";
import { Thumb } from "@/components/base/Thumb";
import { ReviewForm } from "@/components/reviews/ReviewForm";
import { useAppointments } from "@/composables/useAppointments";
import { t } from "@/i18n";
import { formatNumber, formatTime } from "@/lib/format";
import { formatJalaliFullDate } from "@/lib/jalali";
import { bookingDurationMinutes, bookingItems } from "@/lib/booking";
import { canCustomerCancel, showVenueBalance } from "@/lib/bookingOperations";
import { mediaUrl } from "@/lib/media";
import { bookingService } from "@/services";
import type { Booking } from "@/types/models";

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
  const navigate = useNavigate();
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [reviewTarget, setReviewTarget] = useState<Booking | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const reviewedBookingIds = new Set(reviews.map((review) => review.bookingId));
  const now = new Date();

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
          <EmptyState message={t("appointments.empty")} />
        ) : (
          <ul className="grid gap-3">
            {bookings.map((booking) => (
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
                    <Button size="sm" disabled={busyId === booking.id} onClick={() => pay(booking)}>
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
                    reviewedBookingIds.has(booking.id) ? (
                      <p className="text-small text-text-muted">{t("appointments.reviewed")}</p>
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
    </>
  );
}
