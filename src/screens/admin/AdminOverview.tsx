import { Link } from "react-router";
import { AdminSection } from "@/components/admin/AdminSection";
import { AdminState } from "@/components/admin/AdminState";
import { AdminCell, AdminTable } from "@/components/admin/AdminTable";
import { bookingStatusLabel } from "@/components/management/bookingPresentation";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { formatNumber, formatTime } from "@/lib/format";
import { adminService } from "@/services";

export function AdminOverview() {
  const resource = useAdminData("overview", () => Promise.all([
    adminService.getBusinesses(),
    adminService.getUsers(),
    adminService.getBookings(),
    adminService.getFinance(),
  ]));

  return (
    <AdminSection title={t("admin.nav.overview")} description={t("admin.subtitle")}>
      <AdminState resource={resource} isEmpty={([businesses, , bookings]) => businesses.length === 0 && bookings.length === 0}>
        {([businesses, users, bookings, finance]) => (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                [t("admin.overview.businesses"), businesses.length],
                [t("admin.overview.users"), users.length],
                [t("admin.overview.bookings"), bookings.length],
                [t("admin.overview.revenue"), formatNumber(finance.total.commission)],
              ].map(([label, value]) => (
                <div key={String(label)} className="rounded-lg border border-border bg-surface p-4">
                  <p className="text-small text-text-muted">{label}</p>
                  <p className="mt-2 text-figure text-text">{value}</p>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between">
              <h3 className="text-body font-bold text-text">{t("admin.overview.recent")}</h3>
              <Link to="/admin/bookings" className="text-small font-bold text-primary">{t("admin.overview.viewAll")}</Link>
            </div>
            <AdminTable headers={[t("admin.common.booking"), t("admin.common.business"), t("admin.bookings.startsAt"), t("admin.common.status")]}>
              {bookings.slice(0, 6).map((booking) => (
                <tr key={booking.id}>
                  <AdminCell>{booking.id}</AdminCell>
                  <AdminCell>{booking.businessName}</AdminCell>
                  <AdminCell>{formatTime(booking.startsAt)}</AdminCell>
                  <AdminCell>{bookingStatusLabel(booking.status)}</AdminCell>
                </tr>
              ))}
            </AdminTable>
          </>
        )}
      </AdminState>
    </AdminSection>
  );
}
