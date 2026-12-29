import { useEffect, useMemo, useRef, useState } from "react";
import { IconCheck } from "@tabler/icons-react";
import { BottomSheet } from "@/components/base/BottomSheet";
import { Button } from "@/components/base/Button";
import { Input } from "@/components/base/Input";
import { Select } from "@/components/base/Select";
import { Skeleton } from "@/components/base/Skeleton";
import { TimeSlotGrid } from "@/components/base/TimeSlotGrid";
import { JalaliDayStrip } from "@/components/booking/JalaliDayStrip";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { businessAccess } from "@/lib/businessAccess";
import {
  capableStaffForServices,
  isBookableService,
  tehranDayKey,
} from "@/lib/booking";
import { formatJalaliDayMonth, formatNumber, formatTime } from "@/lib/format";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import { bookingService, businessManagementService } from "@/services";
import type {
  Booking,
  BookingAvailability,
  BusinessCustomer,
  BusinessDetail,
} from "@/types/models";
import { cn } from "@/utils/cn";

/** Dispatched after a manual booking saves so open panels can reload (D141). */
export const MANUAL_BOOKING_CREATED_EVENT = "sarvaght:manual-booking-created";

/**
 * Dispatched by the customers panel's per-customer «ثبت نوبت» button (D142):
 * opens this sheet with that customer already picked from the dropdown.
 */
export const MANUAL_BOOKING_REQUEST_EVENT = "sarvaght:manual-booking-request";

export interface ManualBookingRequestDetail {
  businessId: string;
  customer: BusinessCustomer;
}

interface ManualBookingSheetProps {
  businessId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function errorMessage(reason: unknown): string {
  const code = reason instanceof Error ? reason.message : "";
  if (code === "booking:slot_unavailable") return t("manage.panel.slotUnavailable");
  if (code === "booking:entitlement_limit") return t("manage.panel.entitlementLimit");
  if (code === "business:forbidden") return t("manage.panel.forbidden");
  if (code === "business:invalid_phone") return t("auth.invalidPhone");
  return t("appointments.actionError");
}

/**
 * Fast manual-booking flow (MANUAL, D141): pick one of this business's own
 * past customers from the dropdown (which locks the name/phone fields) or
 * type a new walk-in, service(s), staff when the
 * business has any, then a day and a free slot from the same availability
 * engine as online booking. The slot is rechecked by the service at save;
 * a short success state offers «ثبت نوبت دیگر» without closing the sheet.
 */
export function ManualBookingSheet({ businessId, open, onOpenChange }: ManualBookingSheetProps) {
  const { session } = useSession();
  const presetRef = useRef<BusinessCustomer | null>(null);
  const [business, setBusiness] = useState<BusinessDetail | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [customers, setCustomers] = useState<readonly BusinessCustomer[]>([]);
  const [pickedId, setPickedId] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [staffId, setStaffId] = useState("any");
  const [availability, setAvailability] = useState<BookingAvailability | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [slotId, setSlotId] = useState<string | null>(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState(false);
  const [slotRevision, setSlotRevision] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<Booking | null>(null);

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<ManualBookingRequestDetail>).detail;
      if (!detail || detail.businessId !== businessId) return;
      presetRef.current = detail.customer;
      onOpenChange(true);
    };
    window.addEventListener(MANUAL_BOOKING_REQUEST_EVENT, handler);
    return () => window.removeEventListener(MANUAL_BOOKING_REQUEST_EVENT, handler);
  }, [businessId, onOpenChange]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    void Promise.resolve()
      .then(() => {
        if (!active) return null;
        setBusiness(null);
        setLoadError(false);
        setCustomers([]);
        setPickedId("");
        setName("");
        setPhone("");
        setServiceIds([]);
        setStaffId("any");
        setAvailability(null);
        setDay(null);
        setSlotId(null);
        setSlotsError(false);
        setError("");
        setDone(null);
        return Promise.all([
          businessManagementService.getBusiness(businessId),
          Promise.resolve(businessManagementService.listCustomers(businessId)).catch(() => [] as BusinessCustomer[]),
        ]);
      })
      .then((result) => {
        if (!active || !result) return;
        const [detail, ownCustomers] = result;
        setBusiness(detail);
        setCustomers(ownCustomers);
        // D142: a customer picked on the customers page arrives preset and
        // locked, exactly as if chosen from the dropdown.
        const preset = presetRef.current;
        presetRef.current = null;
        if (preset) {
          setPickedId(preset.id);
          setName(preset.name ?? preset.phone);
          setPhone(normalizePhone(preset.phone));
        }
      })
      .catch(() => {
        if (active) setLoadError(true);
      });
    return () => {
      active = false;
    };
  }, [open, businessId]);

  const bookableServices = useMemo(
    () => (business?.services ?? []).filter(isBookableService),
    [business],
  );
  const selectedServices = useMemo(
    () => bookableServices.filter((service) => serviceIds.includes(service.id)),
    [bookableServices, serviceIds],
  );
  const capableStaff = useMemo(
    () => (business ? capableStaffForServices(business, selectedServices) : []),
    [business, selectedServices],
  );
  const staffOptions = useMemo(() => {
    if (!business || (business.staff?.length ?? 0) === 0) return [];
    if (session.role === "staff") {
      const own = new Set(businessAccess(business, session).staff.map((member) => member.id));
      return capableStaff
        .filter((member) => own.has(member.id))
        .map((member) => ({ value: member.id, label: member.name }));
    }
    return [
      { value: "any", label: t("manage.panel.anyStaff") },
      ...capableStaff.map((member) => ({ value: member.id, label: member.name })),
    ];
  }, [business, capableStaff, session]);
  const staffValue = staffOptions.some((option) => option.value === staffId)
    ? staffId
    : staffOptions[0]?.value ?? "";
  const staffBlocked = Boolean(business)
    && (business?.staff?.length ?? 0) > 0
    && serviceIds.length > 0
    && staffOptions.length === 0;
  const staffParam = staffValue && staffValue !== "any" ? staffValue : undefined;

  useEffect(() => {
    let active = true;
    if (!open || serviceIds.length === 0) {
      void Promise.resolve().then(() => {
        if (active) {
          setAvailability(null);
          setSlotsLoading(false);
        }
      });
      return () => {
        active = false;
      };
    }
    void Promise.resolve()
      .then(() => {
        if (!active) return null;
        setSlotsLoading(true);
        setSlotsError(false);
        return bookingService.getAvailability({
          businessId,
          serviceIds,
          staffId: staffParam,
          date: day ?? undefined,
        });
      })
      .then((result) => {
        if (!active || !result) return;
        setAvailability(result);
        setSlotsLoading(false);
        if (result.date && result.date !== day) setDay(result.date);
        setSlotId((current) =>
          current && result.slots.some((slot) => slot.id === current) ? current : null,
        );
      })
      .catch(() => {
        if (active) {
          setSlotsLoading(false);
          setSlotsError(true);
        }
      });
    return () => {
      active = false;
    };
  }, [open, businessId, serviceIds, staffParam, day, slotRevision]);

  const timelineSlots = useMemo(() => {
    if (!availability) return [];
    const byId = new Map<string, { id: string; label: string; disabled?: boolean }>();
    for (const slot of availability.takenSlots) {
      byId.set(slot.id, { id: slot.id, label: formatTime(slot.startsAt), disabled: true });
    }
    for (const slot of availability.slots) {
      byId.set(slot.id, { id: slot.id, label: formatTime(slot.startsAt) });
    }
    return [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));
  }, [availability]);

  const slot = availability?.slots.find((item) => item.id === slotId) ?? null;
  const phoneValid = phone === "" || isValidPhone(phone);
  const canSave = Boolean(
    business && name.trim() && serviceIds.length > 0 && slot && !staffBlocked && !saving,
  );

  const toggleService = (serviceId: string) => {
    setServiceIds((current) =>
      current.includes(serviceId)
        ? current.filter((item) => item !== serviceId)
        : [...current, serviceId],
    );
    setSlotId(null);
  };

  // Picking a past customer locks the name/phone fields; clearing the
  // pick unlocks them for a manually typed walk-in (one path or the other).
  const pickCustomer = (customerId: string) => {
    setPickedId(customerId);
    const customer = customers.find((item) => item.id === customerId);
    if (customer) {
      setName(customer.name ?? customer.phone);
      setPhone(normalizePhone(customer.phone));
    }
  };

  const clearPicked = () => {
    setPickedId("");
    setName("");
    setPhone("");
  };

  const resetForAnother = () => {
    setDone(null);
    setName("");
    setPhone("");
    setPickedId("");
    setSlotId(null);
    setError("");
    void Promise.resolve(businessManagementService.listCustomers(businessId))
      .then((ownCustomers) => setCustomers(ownCustomers))
      .catch(() => undefined);
  };

  const save = async () => {
    if (!slot) return;
    if (phone && !isValidPhone(phone)) {
      setError(t("auth.invalidPhone"));
      return;
    }
    setSaving(true);
    setError("");
    try {
      const created = await businessManagementService.createManualBooking(businessId, {
        customerName: name.trim(),
        customerPhone: phone || undefined,
        serviceIds,
        staffId: staffParam,
        startsAt: slot.startsAt,
      });
      setDone(created);
      window.dispatchEvent(new CustomEvent(MANUAL_BOOKING_CREATED_EVENT, { detail: { businessId } }));
    } catch (reason) {
      setError(errorMessage(reason));
      // The slot may have just been taken: refresh availability immediately.
      setSlotRevision((value) => value + 1);
    } finally {
      setSaving(false);
    }
  };

  const today = business ? tehranDayKey(business.serverTime ?? new Date()) : "";

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      fullScreen
      title={t("manage.panel.manualBooking")}
      footer={done ? undefined : (
        <Button block size="lg" onClick={() => void save()} disabled={!canSave}>
          {saving ? t("common.loading") : t("manage.panel.manualBooking")}
        </Button>
      )}
    >
      {done ? (
        <div className="flex flex-col items-center gap-4 py-10 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-success-bg">
            <IconCheck className="icon-xl text-success" aria-hidden="true" />
          </span>
          <h2 className="text-title font-bold text-text">{t("manage.manual.successTitle")}</h2>
          <p className="text-small text-text-muted">
            {done.customerName ?? name} · {done.serviceName} · {formatJalaliDayMonth(done.startsAt)} · {formatTime(done.startsAt)}
          </p>
          <div className="flex w-full flex-col gap-2">
            <Button block onClick={resetForAnother}>{t("manage.manual.addAnother")}</Button>
            <Button block variant="soft" onClick={() => onOpenChange(false)}>{t("ui.close")}</Button>
          </div>
        </div>
      ) : loadError ? (
        <p role="alert" className="text-small text-danger">{t("common.error")}</p>
      ) : !business ? (
        <div aria-busy="true" aria-label={t("common.loading")} className="flex flex-col gap-3">
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-3 border-b border-border pb-5" aria-label={t("manage.manual.customerTitle")}>
            <div>
              <h2 className="text-section text-text">{t("manage.manual.customerTitle")}</h2>
              <p className="text-small leading-5 text-text-muted">{t("manage.manual.customerHint")}</p>
            </div>
            {customers.length > 0 ? (
              <Select
                label={t("manage.manual.existingCustomer")}
                placeholder={t("manage.manual.customerSelectPlaceholder")}
                options={customers.map((customer) => ({
                  value: customer.id,
                  label: customer.name
                    ? `${customer.name} · ${normalizePhone(customer.phone)}`
                    : normalizePhone(customer.phone),
                }))}
                value={pickedId || null}
                onChange={pickCustomer}
              />
            ) : null}
            <Input
              label={t("manage.panel.customerName")}
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              disabled={Boolean(pickedId)}
            />
            <Input
              label={t("manage.panel.phoneOptional")}
              value={phone}
              onChange={(event) => setPhone(normalizePhone(event.target.value).replace(/\D/g, "").slice(0, 11))}
              dir="ltr"
              inputMode="tel"
              autoComplete="tel"
              disabled={Boolean(pickedId)}
              helperText={t("manage.panel.manualBookingPhoneHint")}
              error={phone && !phoneValid ? t("auth.invalidPhone") : undefined}
            />
            {pickedId ? (
              <Button variant="soft" size="sm" onClick={clearPicked} className="self-start">
                {t("manage.manual.clearPicked")}
              </Button>
            ) : null}
          </section>

          <section className="flex flex-col gap-2 border-b border-border pb-5" aria-label={t("manage.panel.service")}>
            <h2 className="text-section text-text">{t("manage.panel.service")}</h2>
            <div className="grid grid-cols-2 gap-2">
              {bookableServices.map((service) => {
                const checked = serviceIds.includes(service.id);
                return (
                  <button
                    key={service.id}
                    type="button"
                    aria-pressed={checked}
                    onClick={() => toggleService(service.id)}
                    className={cn(
                      "pressable flex min-h-16 w-full items-center gap-3 rounded-md border px-4 py-3 text-start",
                      checked ? "border-primary bg-primary/10 text-text" : "border-border bg-surface text-text",
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body font-bold">{service.name}</span>
                      <span className="mt-1 block text-small text-text-muted">
                        {t("common.minutes", { count: formatNumber(service.durationMinutes ?? 0) })}
                        {service.price != null ? ` · ${formatNumber(service.price)} ${t("common.currency")}` : ""}
                      </span>
                    </span>
                    {checked ? <IconCheck className="icon-md shrink-0 text-primary" aria-hidden="true" /> : null}
                  </button>
                );
              })}
            </div>
          </section>

          {(business.staff?.length ?? 0) > 0 ? (
            <section className="border-b border-border pb-5" aria-label={t("manage.panel.staff")}>
              {staffBlocked ? (
                <p role="status" className="text-small text-text-muted">{t("manage.manual.staffUnavailable")}</p>
              ) : (
                <Select
                  label={t("manage.panel.staff")}
                  options={staffOptions}
                  value={staffValue || null}
                  onChange={setStaffId}
                />
              )}
            </section>
          ) : null}

          <section className="flex flex-col gap-2 border-b border-border pb-5" aria-label={t("booking.dateLabel")}>
            <h2 className="text-section text-text">{t("booking.dateLabel")}</h2>
            {serviceIds.length === 0 ? (
              <p className="text-small text-text-muted">{t("manage.manual.pickService")}</p>
            ) : slotsLoading ? (
              <div aria-busy="true" aria-label={t("common.loading")}><Skeleton className="h-20 w-full rounded-lg" /></div>
            ) : slotsError ? (
              <div className="flex flex-col items-start gap-2">
                <p className="text-small text-danger">{t("common.error")}</p>
                <Button variant="soft" size="sm" onClick={() => setSlotRevision((value) => value + 1)}>{t("common.retry")}</Button>
              </div>
            ) : availability ? (
              <JalaliDayStrip days={availability.days} value={day} today={today} onChange={(date) => { setDay(date); setSlotId(null); }} />
            ) : null}
          </section>

          {serviceIds.length > 0 && !slotsLoading && !slotsError && availability ? (
            <section className="flex flex-col gap-2" aria-label={t("manage.manual.slotLabel")}>
              {timelineSlots.length > 0 ? (
                <TimeSlotGrid
                  label={t("manage.manual.slotLabel")}
                  slots={timelineSlots}
                  value={slotId}
                  onChange={setSlotId}
                />
              ) : (
                <p className="text-small text-text-muted">{t("manage.manual.noSlots")}</p>
              )}
            </section>
          ) : null}

          {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
        </div>
      )}
    </BottomSheet>
  );
}
