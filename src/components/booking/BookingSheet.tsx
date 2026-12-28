import { IconCheck, IconClock, IconPlus, IconX } from "@tabler/icons-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { BottomSheet } from "@/components/base/BottomSheet";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { EmptyState } from "@/components/base/EmptyState";
import { Select } from "@/components/base/Select";
import { Skeleton } from "@/components/base/Skeleton";
import { TimeSlotGrid } from "@/components/base/TimeSlotGrid";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import {
  capableStaffForServices,
  isBookableService,
  tehranDayKey,
} from "@/lib/booking";
import type { BookingDraft } from "@/lib/bookingDraft";
import { formatNumber, formatTime } from "@/lib/format";
import { bookingService } from "@/services";
import type { Booking, BookingAvailability, Service } from "@/types/models";
import { cn } from "@/utils/cn";
import { BookingSummary } from "./BookingSummary";
import { JalaliDayStrip } from "./JalaliDayStrip";

export type BookingSheetStep = "select" | "payment" | "confirmed";

interface BookingSheetProps {
  businessId: string;
  business: import("@/types/models").BusinessDetail;
  open: boolean;
  step: BookingSheetStep;
  draft: BookingDraft;
  onDraftChange: (patch: Partial<BookingDraft>) => void;
  onStepChange: (step: BookingSheetStep) => void;
  onClose: () => void;
  onRequireLogin: () => void;
}

/** Modal multi-service booking flow; all availability comes from the typed booking service. */
export function BookingSheet({
  businessId,
  business,
  open,
  step,
  draft,
  onDraftChange,
  onStepChange,
  onClose,
  onRequireLogin,
}: BookingSheetProps) {
  const navigate = useNavigate();
  const { session } = useSession();
  const [availability, setAvailability] = useState<BookingAvailability | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotError, setSlotError] = useState(false);
  const [slotRevision, setSlotRevision] = useState(0);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentFailed, setPaymentFailed] = useState(false);
  const draftRef = useRef(draft);
  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  const bookableServices = useMemo(() => business.services.filter(isBookableService), [business.services]);
  const selectedServices = useMemo(() => draft.serviceIds
    .map((id) => business.services.find((service) => service.id === id && isBookableService(service)))
    .filter((service): service is Service => Boolean(service)), [business.services, draft.serviceIds]);
  const eligibleStaff = useMemo(
    () => capableStaffForServices(business, selectedServices),
    [business, selectedServices],
  );
  const staff = eligibleStaff.find((item) => item.id === draft.staffId);
  const slot = availability?.slots.find((item) => item.id === draft.slotId);
  const assignedStaff = eligibleStaff.find((item) => item.id === slot?.staffId) ?? staff;
  const serverTime = availability?.serverTime ?? business.serverTime ?? new Date().toISOString();
  const today = tehranDayKey(serverTime);
  const timelineSlots = useMemo(() => {
    if (!availability) return [];
    const available = availability.slots.map((item) => ({
      id: item.id,
      label: formatTime(item.startsAt),
      disabled: false,
      startsAt: item.startsAt,
    }));
    const taken = (availability.takenSlots ?? []).map((item) => ({
      id: item.id,
      label: `${formatTime(item.startsAt)} · ${t("booking.taken")}`,
      disabled: true,
      startsAt: item.startsAt,
    }));
    return [...available, ...taken]
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      .map((item) => ({ id: item.id, label: item.label, disabled: item.disabled }));
  }, [availability]);

  useEffect(() => {
    let active = true;
    if (!open || selectedServices.length === 0) {
      void Promise.resolve().then(() => {
        if (active) {
          setAvailability(null);
          setLoadingSlots(false);
          setSlotError(false);
        }
      });
      return () => { active = false; };
    }
    void Promise.resolve()
      .then(() => {
        if (active) {
          setLoadingSlots(true);
          setSlotError(false);
        }
        return bookingService.getAvailability({
          businessId,
          serviceIds: selectedServices.map((service) => service.id),
          date: draft.date ?? undefined,
          staffId: draft.staffId ?? undefined,
        });
      })
      .then((result) => {
        if (!active) return;
        setAvailability(result);
        const current = draftRef.current;
        const slotId = current.slotId && result.slots.some((item) => item.id === current.slotId)
          ? current.slotId
          : null;
        if (result.date !== current.date || slotId !== current.slotId) {
          onDraftChange({ date: result.date, slotId });
        }
      })
      .catch(() => {
        if (active) setSlotError(true);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => { active = false; };
  }, [open, businessId, business, selectedServices, draft.date, draft.staffId, slotRevision, onDraftChange]);

  // Going Back from checkout/confirmation reverses to selection and discards transient checkout.
  useEffect(() => {
    if (step !== "select") return;
    void Promise.resolve().then(() => {
      setBooking(null);
      setError(null);
      setPaymentFailed(false);
    });
  }, [step]);

  const resetCheckout = () => {
    setBooking(null);
    setError(null);
    setPaymentFailed(false);
  };

  const changeServices = (serviceId: string) => {
    const exists = draft.serviceIds.includes(serviceId);
    const serviceIds = exists
      ? draft.serviceIds.filter((id) => id !== serviceId)
      : [...draft.serviceIds, serviceId];
    const nextServices = serviceIds
      .map((id) => business.services.find((service) => service.id === id && isBookableService(service)))
      .filter((service): service is Service => Boolean(service));
    const nextStaff = nextServices.length > 0 && draft.staffId && capableStaffForServices(business, nextServices)
      .some((staffMember) => staffMember.id === draft.staffId)
      ? draft.staffId
      : null;
    resetCheckout();
    onDraftChange({ serviceIds, staffId: nextStaff, slotId: null });
  };

  const changeDate = (date: string) => {
    resetCheckout();
    onDraftChange({ date, slotId: null });
  };

  const changeStaff = (staffId: string | null) => {
    resetCheckout();
    onDraftChange({ staffId, slotId: null });
  };

  const createBooking = async () => {
    if (!slot || selectedServices.length === 0) return;
    if (!session.userId) {
      onRequireLogin();
      return;
    }
    setSubmitting(true);
    setError(null);
    setPaymentFailed(false);
    try {
      const created = await bookingService.create({
        businessId,
        serviceIds: selectedServices.map((service) => service.id),
        startsAt: slot.startsAt,
        staffId: draft.staffId ?? undefined,
      });
      setBooking(created);
      onStepChange(created.status === "checkout" ? "payment" : "confirmed");
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      if (code === "booking:authentication_required") onRequireLogin();
      else if (code === "booking:entitlement_limit") setError(t("booking.entitlementLimit"));
      else setError(t("booking.error"));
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
      if (result.booking.status === "confirmed") onStepChange("confirmed");
    } catch {
      setError(t("booking.paymentError"));
      setPaymentFailed(true);
    } finally {
      setSubmitting(false);
    }
  };

  const confirmed = step === "confirmed" && booking?.status === "confirmed";
  const checkout = step === "payment" && booking?.status === "checkout";
  const footer = confirmed && booking ? (
    <Button size="lg" block onClick={() => navigate("/appointments")}>{t("booking.viewAppointments")}</Button>
  ) : checkout && booking ? (
    <Button size="lg" block onClick={payDeposit} disabled={submitting}>
      {submitting ? t("common.loading") : t("booking.payDeposit")}
    </Button>
  ) : !session.userId ? (
    <Button size="lg" block onClick={onRequireLogin}>{t("auth.loginTitle")}</Button>
  ) : (
    <Button
      size="lg"
      block
      disabled={selectedServices.length === 0 || !draft.date || !slot || submitting}
      onClick={createBooking}
    >
      {submitting ? t("common.loading") : t("booking.confirm")}
    </Button>
  );

  return (
    <BottomSheet
      open={open}
      onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}
      title={t("booking.title")}
      description={t("booking.subtitle")}
      fullScreen
      footer={footer}
    >
      {confirmed && booking ? (
        <Card className="flex flex-col gap-3 p-4 text-center">
          <p className="text-section font-bold text-success">{t("booking.confirmed")}</p>
          <p className="text-body text-text-muted">{t("booking.confirmedHint")}</p>
          <p className="text-body text-text">
            {t("booking.totalPrice")}: {t("common.price", { amount: formatNumber(booking.totalPrice) })}
          </p>
        </Card>
      ) : checkout && booking ? (
        <div className="flex flex-col gap-4">
          <BookingSummary booking={booking} date={booking.startsAt} staff={eligibleStaff.find((item) => item.id === booking.staffId) ?? assignedStaff} />
          <Card className="flex flex-col gap-3 p-4">
            <h2 className="text-section text-text">{t("booking.depositPayment")}</h2>
            <p className="text-body text-text-muted">{t("booking.depositHint")}</p>
            {paymentFailed && <p role="alert" className="text-body text-danger">{t("booking.paymentFailed")}</p>}
            {error && <p role="alert" className="text-body text-danger">{error}</p>}
          </Card>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <section className="flex flex-col gap-3" aria-label={t("booking.servicesLabel")}>
            <div>
              <h2 className="text-section text-text">{t("booking.servicesLabel")}</h2>
              <p className="text-small text-text-muted">{t("booking.multiServiceHint")}</p>
            </div>
            <div className="grid gap-2">
              {bookableServices.map((service) => {
                const selected = draft.serviceIds.includes(service.id);
                return (
                  <button
                    key={service.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => changeServices(service.id)}
                    className={cn(
                      "pressable flex items-center gap-3 rounded-lg border p-3 text-start transition-motion",
                      selected ? "border-primary bg-surface-2" : "border-border bg-gradient-card",
                    )}
                  >
                    <span className={cn("grid size-7 shrink-0 place-items-center rounded-full", selected ? "bg-primary text-on-primary" : "bg-surface-2 text-text-muted")}>
                      {selected ? <IconCheck className="icon-sm" aria-hidden="true" /> : <IconPlus className="icon-sm" aria-hidden="true" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body font-bold text-text">{service.name}</span>
                      <span className="mt-0.5 flex items-center gap-1 text-small text-text-muted">
                        <IconClock className="icon-sm" aria-hidden="true" />
                        {t("common.minutes", { count: formatNumber(service.durationMinutes ?? 0) })}
                        {" · "}
                        {t("common.price", { amount: formatNumber(service.price ?? 0) })}
                      </span>
                    </span>
                    {selected ? <IconX className="icon-md text-text-muted" aria-hidden="true" /> : null}
                  </button>
                );
              })}
            </div>
          </section>

          {selectedServices.length === 0 ? (
            <EmptyState message={t("booking.selectService")} />
          ) : (
            <>
              <section className="flex flex-col gap-2" aria-label={t("booking.dateLabel")}>
                <h2 className="text-section text-text">{t("booking.dateLabel")}</h2>
                {loadingSlots ? (
                  <div aria-busy="true" aria-label={t("common.loading")}><Skeleton className="h-20 w-full rounded-lg" /></div>
                ) : slotError ? (
                  <EmptyState
                    message={t("common.error")}
                    action={<Button variant="soft" size="sm" onClick={() => setSlotRevision((value) => value + 1)}>{t("common.retry")}</Button>}
                  />
                ) : availability ? (
                  <JalaliDayStrip
                    days={availability.days}
                    value={draft.date}
                    today={today}
                    onChange={changeDate}
                  />
                ) : null}
              </section>

              {(business.staff?.length ?? 0) > 1 && eligibleStaff.length > 0 ? (
                <Select
                  label={t("booking.staffLabel")}
                  options={[
                    { value: "any", label: t("booking.anyStaff") },
                    ...eligibleStaff.map((item) => ({ value: item.id, label: item.name })),
                  ]}
                  value={staff?.id ?? "any"}
                  onChange={(value) => changeStaff(value === "any" ? null : value)}
                />
              ) : null}

              <section className="flex flex-col gap-2" aria-live="polite">
                <h2 className="text-section text-text">{t("booking.timeLabel")}</h2>
                {loadingSlots ? (
                  <div aria-busy="true" aria-label={t("common.loading")}><Skeleton className="h-24 w-full rounded-lg" /></div>
                ) : slotError ? (
                  <EmptyState
                    message={t("common.error")}
                    action={<Button variant="soft" size="sm" onClick={() => setSlotRevision((value) => value + 1)}>{t("common.retry")}</Button>}
                  />
                ) : !draft.date ? (
                  <EmptyState message={t("booking.noAvailableDays")} />
                ) : !slot && availability && availability.slots.length === 0 && timelineSlots.length === 0 ? (
                  <EmptyState message={t("booking.noSlots")} />
                ) : availability ? (
                  <TimeSlotGrid
                    label={t("booking.timeLabel")}
                    slots={timelineSlots}
                    value={draft.slotId}
                    onChange={(slotId) => {
                      resetCheckout();
                      onDraftChange({ slotId });
                    }}
                  />
                ) : null}
              </section>
            </>
          )}

          <BookingSummary services={selectedServices} date={draft.date} slot={slot} staff={assignedStaff} booking={booking} />
          {error && <p role="alert" className="text-body text-danger">{error}</p>}
        </div>
      )}
    </BottomSheet>
  );
}
