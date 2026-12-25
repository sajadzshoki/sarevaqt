import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { BookingSummary } from "@/components/booking/BookingSummary";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { DatePicker } from "@/components/base/DatePicker";
import { EmptyState } from "@/components/base/EmptyState";
import { PageHeader } from "@/components/profile/PageHeader";
import { Select } from "@/components/base/Select";
import { Skeleton } from "@/components/base/Skeleton";
import { TimeSlotGrid } from "@/components/base/TimeSlotGrid";
import { useBusinessDetail } from "@/composables/useBusinessDetail";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { formatTime } from "@/lib/format";
import { bookingService } from "@/services";
import type { Booking, BookingSlot } from "@/types/models";

interface BookingScreenProps {
  id: string;
  onBack: () => void;
}

export function BookingScreen({ id, onBack }: BookingScreenProps) {
  const business = useBusinessDetail(id);
  const { session } = useSession();
  const navigate = useNavigate();
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [date, setDate] = useState<Date | null>(null);
  const [staffId, setStaffId] = useState<string | null>(null);
  const [slotId, setSlotId] = useState<string | null>(null);
  const [slots, setSlots] = useState<BookingSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotError, setSlotError] = useState(false);
  const [slotRevision, setSlotRevision] = useState(0);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentFailed, setPaymentFailed] = useState(false);

  const service = business?.services.find((item) => item.id === serviceId && item.active !== false);
  const staff = business?.staff?.find((item) => item.id === staffId);
  const slot = slots.find((item) => item.id === slotId);
  const serverTime = useMemo(
    () => business?.serverTime ? new Date(business.serverTime) : new Date(),
    [business],
  );
  const bookableServices = business?.services.filter((item) =>
    item.active !== false && (item.durationMinutes ?? 0) > 0 && item.price != null,
  ) ?? [];

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoadingSlots(true);
          setSlotError(false);
        }
        if (!business || !service || !date) return [];
        return bookingService.getSlots({
          businessId: id,
          serviceId: service.id,
          date: date.toISOString(),
          staffId: staffId ?? undefined,
        });
      })
      .then((items) => {
        if (active) {
          setSlots(items);
          setSlotId(null);
        }
      })
      .catch(() => {
        if (active) setSlotError(true);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [id, business, service, date, staffId, slotRevision]);

  const resetCheckout = () => {
    setBooking(null);
    setSlotId(null);
    setError(null);
    setPaymentFailed(false);
  };

  const createBooking = async () => {
    if (!service || !slot || !date) return;
    setSubmitting(true);
    setError(null);
    setPaymentFailed(false);
    try {
      const created = await bookingService.create({
        businessId: id,
        serviceId: service.id,
        startsAt: slot.startsAt,
        staffId: staffId ?? undefined,
      });
      setBooking(created);
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      setError(code === "booking:authentication_required" ? t("booking.loginRequired") : t("booking.error"));
    } finally {
      setSubmitting(false);
    }
  };

  const payDeposit = async () => {
    if (!booking) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await bookingService.pay(booking.id);
      setBooking(result.booking);
      setPaymentFailed(result.payment.status === "failed");
    } catch {
      setError(t("booking.paymentError"));
      setPaymentFailed(true);
    } finally {
      setSubmitting(false);
    }
  };

  if (!business) {
    return (
      <main className="flex min-h-dvh items-center justify-center px-4 pb-cta pt-safe">
        <Card className="p-4 text-center">
          <p className="text-body text-text-muted">{t("business.notFound")}</p>
          <Button variant="soft" className="mt-3" onClick={onBack}>{t("common.back")}</Button>
        </Card>
      </main>
    );
  }

  if ((business.mode ?? "booking") === "showcase") {
    return (
      <main className="flex min-h-dvh flex-col gap-4 px-4 pb-cta pt-safe">
        <PageHeader title={t("booking.title")} onBack={onBack} />
        <EmptyState message={t("booking.showcaseUnavailable")} />
      </main>
    );
  }

  if (!session.userId) {
    return (
      <main className="flex min-h-dvh flex-col gap-4 px-4 pb-cta pt-safe">
        <PageHeader title={t("booking.title")} onBack={onBack} />
        <EmptyState
          message={t("booking.loginRequired")}
          action={<Button onClick={() => navigate("/auth/login")}>{t("auth.loginTitle")}</Button>}
        />
      </main>
    );
  }

  const confirmed = booking?.status === "confirmed";
  const checkout = booking?.status === "checkout";

  return (
    <main className="flex flex-col gap-5 px-4 pb-cta pt-safe">
      <PageHeader title={t("booking.title")} description={t("booking.subtitle")} onBack={onBack} />

      {confirmed ? (
        <Card className="flex flex-col gap-3 p-4 text-center">
          <p className="text-section font-bold text-success">{t("booking.confirmed")}</p>
          <p className="text-body text-text-muted">{t("booking.confirmedHint")}</p>
          <Button onClick={() => navigate("/appointments")}>{t("booking.viewAppointments")}</Button>
        </Card>
      ) : (
        <>
          <section className="flex flex-col gap-3" aria-label={t("booking.title")}>
            <Select
              label={t("booking.serviceLabel")}
              options={bookableServices.map((item) => ({ value: item.id, label: item.name }))}
              value={serviceId}
              onChange={(value) => { setServiceId(value); resetCheckout(); }}
              placeholder={t("booking.servicePlaceholder")}
            />
            <DatePicker
              label={t("booking.dateLabel")}
              value={date}
              minDate={serverTime}
              onChange={(value) => { setDate(value); resetCheckout(); }}
            />
            {(business.staff?.length ?? 0) > 1 && (
              <Select
                label={t("booking.staffLabel")}
                options={[
                  { value: "any", label: t("booking.anyStaff") },
                  ...(business.staff ?? []).filter((item) => item.active).map((item) => ({ value: item.id, label: item.name })),
                ]}
                value={staffId ?? "any"}
                onChange={(value) => { setStaffId(value === "any" ? null : value); resetCheckout(); }}
              />
            )}
          </section>

          <section className="flex flex-col gap-2" aria-live="polite">
            <h2 className="text-section text-text">{t("booking.timeLabel")}</h2>
            {loadingSlots ? (
              <div aria-busy="true" aria-label={t("common.loading")}><Skeleton className="h-24 w-full rounded-lg" /></div>
            ) : slotError ? (
              <EmptyState
                message={t("common.error")}
                action={<Button variant="soft" size="sm" onClick={() => setSlotRevision((value) => value + 1)}>{t("common.retry")}</Button>}
              />
            ) : !service || !date ? (
              <EmptyState message={t("booking.selectServiceAndDate")} />
            ) : slots.length === 0 ? (
              <EmptyState message={t("booking.noSlots")} />
            ) : (
              <TimeSlotGrid
                label={t("booking.timeLabel")}
                slots={slots.map((item) => ({ id: item.id, label: formatTime(item.startsAt) }))}
                value={slotId}
                onChange={setSlotId}
              />
            )}
          </section>

          <BookingSummary service={service} date={date} slot={slot} staff={staff} booking={booking} />

          {checkout && booking ? (
            <Card className="flex flex-col gap-3 p-4">
              <h2 className="text-section text-text">{t("booking.depositPayment")}</h2>
              <p className="text-body text-text-muted">{t("booking.depositHint")}</p>
              {paymentFailed && <p role="alert" className="text-body text-danger">{t("booking.paymentFailed")}</p>}
              {error && <p role="alert" className="text-body text-danger">{error}</p>}
              <Button onClick={payDeposit} disabled={submitting}>
                {submitting ? t("common.loading") : t("booking.payDeposit")}
              </Button>
            </Card>
          ) : (
            <div className="flex flex-col gap-2">
              {error && <p role="alert" className="text-body text-danger">{error}</p>}
              <Button
                size="lg"
                block
                disabled={!service || !date || !slot || submitting}
                onClick={createBooking}
              >
                {submitting ? t("common.loading") : t("booking.confirm")}
              </Button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
