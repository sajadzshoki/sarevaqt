import { IconEdit } from "@tabler/icons-react";
import { useState } from "react";
import {
  AdminAvatar,
  AdminBadge,
  AdminPageHeader,
  useAdminToast,
  type AdminTone,
} from "@/components/admin/AdminPrimitives";
import {
  AdminFormDrawer,
  AdminSearchableSelect,
  AdminTextInput,
} from "@/components/admin/AdminFormDrawer";
import { DataTable, type AdminColumn } from "@/components/admin/DataTable";
import { AdminState } from "@/components/admin/AdminState";
import { bookingCustomerName, bookingStatusLabel, bookingStatusTone } from "@/components/management/bookingPresentation";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { formatJalaliDate, formatNumber, formatTime } from "@/lib/format";
import { tehranDateTimeToIso } from "@/lib/bookingOperations";
import { adminService } from "@/services";
import type { Booking, BookingStatus, BusinessDetail } from "@/types/models";
import { adminErrorMessage } from "./adminErrors";

const statuses: BookingStatus[] = ["checkout", "confirmed", "in_progress", "completed", "cancelled", "no_show"];

function statusTone(status: BookingStatus): AdminTone {
  return bookingStatusTone(status) as AdminTone;
}

function staffName(booking: Booking, businesses: BusinessDetail[]): string {
  if (!booking.staffId) return "—";
  const business = businesses.find((item) => item.id === booking.businessId);
  return business?.staff?.find((member) => member.id === booking.staffId)?.name ?? booking.staffId;
}

function money(value: number): string {
  return `${formatNumber(value)} تومان`;
}

interface BookingFormValues {
  startsAt: string;
  customerName: string;
  customerPhone: string;
  staffId: string;
  status: BookingStatus;
}

function BookingEditor({ booking, businesses, open, onOpenChange, onSaved }: {
  booking?: Booking;
  businesses: BusinessDetail[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const { showToast } = useAdminToast();
  const business = booking ? businesses.find((item) => item.id === booking.businessId) : undefined;
  const staffOptions = [
    { value: "", label: t("admin.bookings.anyStaff") },
    ...(business?.staff ?? []).filter((member) => member.active).map((member) => ({ value: member.id, label: member.name })),
  ];
  return <AdminFormDrawer<BookingFormValues>
    key={`${booking?.id ?? "none"}-${open}`}
    open={open}
    onOpenChange={onOpenChange}
    title={t("admin.bookings.editTitle")}
    description={`${booking?.businessName ?? ""} · ${booking ? bookingCustomerName(booking) : ""}`}
    submitLabel={t("admin.bookings.save")}
    wide
    initialValues={{
      startsAt: booking?.startsAt.slice(0, 16) ?? "",
      customerName: booking?.customerName ?? booking?.customerId ?? "",
      customerPhone: booking?.customerPhone ?? "",
      staffId: booking?.staffId ?? "",
      status: booking?.status ?? "confirmed",
    }}
    validate={(values) => ({
      ...(!values.startsAt ? { startsAt: t("admin.bookings.startsAt") } : {}),
      ...(!values.customerName.trim() ? { customerName: t("admin.bookings.customerName") } : {}),
    })}
    onSubmit={async (values) => {
      if (!booking) return;
      try {
        await adminService.updateBooking(booking.businessId, booking.id, {
          startsAt: tehranDateTimeToIso(values.startsAt.slice(0, 10), values.startsAt.slice(11, 16)),
          customerName: values.customerName.trim(),
          customerPhone: values.customerPhone.trim() || null,
          staffId: values.staffId || null,
          status: values.status,
        });
      } catch (reason) {
        throw new Error(adminErrorMessage(reason));
      }
      showToast({ title: t("admin.common.saved"), tone: "success" });
      onSaved();
    }}
  >{(values, patch, errors) => <div className="grid gap-4">
    <p className="rounded-lg bg-[var(--admin-soft)] p-3 text-xs leading-6 text-[var(--admin-muted)]">{t("admin.bookings.editHint")}</p>
    <AdminTextInput label={t("admin.bookings.startsAt")} type="datetime-local" value={values.startsAt} onChange={(startsAt) => patch({ startsAt })} error={errors.startsAt} required dir="ltr" />
    <AdminSearchableSelect
      label={t("admin.bookings.staff")}
      value={values.staffId}
      options={staffOptions}
      onChange={(staffId) => patch({ staffId: staffId ?? "" })}
    />
    <AdminTextInput label={t("admin.bookings.customerName")} value={values.customerName} onChange={(customerName) => patch({ customerName })} error={errors.customerName} required />
    <AdminTextInput label={t("admin.bookings.customerPhone")} value={values.customerPhone} onChange={(customerPhone) => patch({ customerPhone })} dir="ltr" />
    <AdminSearchableSelect
      label={t("admin.common.status")}
      value={values.status}
      options={statuses.map((status) => ({ value: status, label: bookingStatusLabel(status) }))}
      onChange={(status) => patch({ status: status as BookingStatus })}
    />
  </div>}
  </AdminFormDrawer>;
}

function moneyRow(label: string, value: number, strong = false) {
  return <div className="flex items-center justify-between gap-3 py-1">
    <span className={strong ? "text-sm font-extrabold" : "text-xs text-[var(--admin-muted)]"}>{label}</span>
    <span className={strong ? "text-sm font-extrabold" : "text-xs font-bold"}>{money(value)}</span>
  </div>;
}

function BookingDetail({ booking, businesses }: { booking: Booking; businesses: BusinessDetail[] }) {
  const items = (booking.items.length > 0 ? booking.items : []).map((item) => ({
    id: item.serviceId,
    name: item.serviceSnapshot.name,
    duration: item.serviceSnapshot.durationMinutes ?? item.durationMinutes,
    price: item.servicePrice,
  }));
  if (items.length === 0) {
    items.push({
      id: booking.serviceSnapshot.id,
      name: booking.serviceSnapshot.name,
      duration: booking.serviceSnapshot.durationMinutes ?? booking.totalDurationMinutes,
      price: booking.servicePrice,
    });
  }
  return <div className="flex flex-col gap-5">
    <div className="flex flex-wrap items-center gap-2">
      <AdminBadge tone={statusTone(booking.status)} dot>{bookingStatusLabel(booking.status)}</AdminBadge>
      <span className="text-[0.6875rem] text-[var(--admin-muted)]" dir="ltr">{booking.id}</span>
      <span className="ms-auto text-xs text-[var(--admin-muted)]">
        {formatJalaliDate(booking.startsAt)} · {formatTime(booking.startsAt)}
      </span>
    </div>
    <section className="flex flex-col gap-2">
      <h3 className="text-xs font-extrabold text-[var(--admin-muted)]">{t("admin.common.business")}</h3>
      <p className="text-sm font-bold">{booking.businessName}</p>
      <p className="text-xs text-[var(--admin-muted)]">{t("admin.bookings.staff")}: {staffName(booking, businesses)}</p>
    </section>
    <section className="flex flex-col gap-2">
      <h3 className="text-xs font-extrabold text-[var(--admin-muted)]">{t("admin.bookings.customer")}</h3>
      <div className="flex items-center gap-2.5">
        <AdminAvatar name={bookingCustomerName(booking)} id={booking.customerId || booking.id} />
        <span>
          <span className="block text-sm font-bold">{bookingCustomerName(booking)}</span>
          {booking.customerPhone ? <span className="block text-xs text-[var(--admin-muted)]" dir="ltr">{booking.customerPhone}</span> : null}
        </span>
      </div>
    </section>
    <section className="flex flex-col gap-2">
      <h3 className="text-xs font-extrabold text-[var(--admin-muted)]">{t("admin.bookings.service")}</h3>
      <ul className="divide-y divide-[var(--admin-line)] rounded-lg border border-[var(--admin-line)]">
        {items.map((item, index) => <li key={`${item.id}-${index}`} className="flex items-center gap-3 px-3 py-2.5">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-bold">{item.name}</span>
            <span className="block text-[0.6875rem] text-[var(--admin-muted)]">{formatNumber(item.duration)} دقیقه</span>
          </span>
          <span className="text-xs font-bold">{money(item.price)}</span>
        </li>)}
      </ul>
    </section>
    <section className="rounded-lg border border-[var(--admin-line)] p-3">
      <h3 className="pb-1 text-xs font-extrabold text-[var(--admin-muted)]">{t("admin.bookings.total")}</h3>
      {moneyRow(t("admin.bookings.total"), booking.totalPrice)}
      {moneyRow(t("admin.bookings.deposit"), booking.depositAmount)}
      {moneyRow(t("admin.bookings.paid"), booking.paidTotal)}
      {moneyRow(t("admin.bookings.balance"), booking.balanceDueAtBusiness, true)}
      {booking.refundedAmount ? moneyRow("بازپرداخت‌شده", booking.refundedAmount) : null}
      <p className="pt-2 text-[0.6875rem] text-[var(--admin-muted)]">
        {t("admin.bookings.createdAt")}: {formatJalaliDate(booking.createdAt)} · {formatTime(booking.createdAt)}
        {booking.cancelledBy ? ` · لغوشده توسط: ${t(booking.cancelledBy === "customer" ? "admin.users.roleCustomer" : booking.cancelledBy === "business" ? "admin.common.business" : "admin.users.roleStaff")}` : ""}
      </p>
    </section>
  </div>;
}

export function AdminBookings() {
  const resource = useAdminData("admin-bookings", () => Promise.all([
    adminService.getBookings(),
    adminService.getBusinesses(),
  ]));
  const [editing, setEditing] = useState<Booking>();

  return <AdminState resource={resource}>{([bookings, businesses], reload) => {
    const columns: AdminColumn<Booking>[] = [
      {
        key: "id",
        label: t("admin.common.booking"),
        value: (booking) => booking.id,
        render: (booking) => <span className="font-mono text-[0.6875rem]" dir="ltr">{booking.id.slice(-12)}</span>,
      },
      {
        key: "business",
        label: t("admin.common.business"),
        value: (booking) => booking.businessName,
        render: (booking) => <span className="font-bold">{booking.businessName}</span>,
      },
      {
        key: "customer",
        label: t("admin.bookings.customer"),
        value: (booking) => `${bookingCustomerName(booking)} ${booking.customerPhone ?? ""}`,
        render: (booking) => <span className="flex items-center gap-2.5">
          <AdminAvatar name={bookingCustomerName(booking)} id={booking.customerId || booking.id} />
          <span><span className="block font-bold">{bookingCustomerName(booking)}</span>{booking.customerPhone ? <span className="block text-[0.6875rem] text-[var(--admin-muted)]" dir="ltr">{booking.customerPhone}</span> : null}</span>
        </span>,
      },
      {
        key: "service",
        label: t("admin.bookings.service"),
        value: (booking) => booking.items.map((item) => item.serviceSnapshot.name).join("، ") || booking.serviceName,
        render: (booking) => booking.items.map((item) => item.serviceSnapshot.name).join("، ") || booking.serviceName,
        hideBelowXl: true,
      },
      {
        key: "staff",
        label: t("admin.bookings.staff"),
        value: (booking) => staffName(booking, businesses),
        render: (booking) => staffName(booking, businesses),
        hideBelowXl: true,
      },
      {
        key: "startsAt",
        label: t("admin.bookings.startsAt"),
        value: (booking) => formatJalaliDate(booking.startsAt),
        sortValue: (booking) => booking.startsAt,
        render: (booking) => <span>{formatJalaliDate(booking.startsAt)}<span className="block text-[0.6875rem] text-[var(--admin-muted)]">{formatTime(booking.startsAt)}</span></span>,
      },
      {
        key: "deposit",
        label: t("admin.bookings.deposit"),
        value: (booking) => booking.depositAmount,
        render: (booking) => formatNumber(booking.depositAmount),
      },
      {
        key: "paid",
        label: t("admin.bookings.paid"),
        value: (booking) => booking.paidTotal,
        render: (booking) => formatNumber(booking.paidTotal),
        hideBelowXl: true,
      },
      {
        key: "status",
        label: t("admin.common.status"),
        value: (booking) => booking.status,
        render: (booking) => <AdminBadge tone={statusTone(booking.status)} dot>{bookingStatusLabel(booking.status)}</AdminBadge>,
      },
    ];
    return <div className="flex flex-col gap-5">
      <AdminPageHeader
        breadcrumb={[t("admin.bookings.title")]}
        title={t("admin.bookings.title")}
        description={t("admin.bookings.description")}
      />
      <p className="text-xs leading-6 text-[var(--admin-muted)]">{t("admin.bookings.noCreateNote")}</p>
      <DataTable<Booking>
        title={t("admin.bookings.title")}
        rows={bookings}
        columns={columns}
        pageSize={10}
        mobileCards
        search={(booking) => `${booking.id} ${bookingCustomerName(booking)} ${booking.customerPhone ?? ""} ${booking.businessName} ${booking.serviceName}`}
        filters={[
          {
            key: "status",
            label: t("admin.common.status"),
            value: (booking) => booking.status,
            options: statuses.map((status) => ({ value: status, label: bookingStatusLabel(status) })),
          },
          {
            key: "business",
            label: t("admin.common.business"),
            value: (booking) => booking.businessId,
            options: businesses.map((business) => ({ value: business.id, label: business.name })),
          },
        ]}
        actions={(booking) => [{ label: t("admin.bookings.editTitle"), icon: IconEdit, run: () => setEditing(booking) }]}
        detail={(booking) => <BookingDetail booking={booking} businesses={businesses} />}
        detailTitle={(booking) => `${t("admin.common.booking")} · ${bookingCustomerName(booking)}`}
      />
      <BookingEditor
        booking={editing}
        businesses={businesses}
        open={editing !== undefined}
        onOpenChange={(next) => { if (!next) setEditing(undefined); }}
        onSaved={() => { setEditing(undefined); reload(); }}
      />
    </div>;
  }}</AdminState>;
}
