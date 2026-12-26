import dashboardJson from "@/mocks/dashboard.json";
import { findBusinessDetail } from "@/mocks/businessDirectory";
import { readBookings } from "@/mocks/bookingStore";
import { ensureLedgerForBookings } from "@/mocks/ledgerStore";
import { readJson } from "@/mocks/store";
import { readScenario, scenarioDelay, scenarioNow } from "@/mocks/scenario";
import { businessAccess, businessBookings } from "@/lib/businessAccess";
import { tehranDayKey } from "@/lib/booking";
import { dashboardIncome } from "@/lib/ledger";
import type { Appointment, Booking, DashboardData } from "@/types/models";
import type { DashboardService, MaybePromise } from "../types";
import { guestSession } from "../session/defaults";

const base = dashboardJson as DashboardData;

function appointmentFromBooking(booking: Booking): Appointment {
  return {
    id: booking.id,
    customer: {
      id: booking.customerId,
      name: booking.customerName ?? booking.customerId ?? booking.id,
      avatarUrl: booking.customerAvatarUrl,
    },
    serviceName: booking.serviceName ?? booking.serviceId ?? "",
    startsAt: booking.startsAt,
    status: booking.status,
  };
}

/** Build today's counts and latest rows from the same authorized booking collection. */
function fromBookings(
  data: DashboardData,
  bookings: readonly Booking[],
  income: DashboardData["income"],
  hasUnreadNotifications: boolean,
): DashboardData {
  const today = tehranDayKey(data.serverTime);
  const todays = bookings.filter((booking) => tehranDayKey(booking.startsAt) === today);
  const latest = [...bookings]
    .sort((a, b) => b.startsAt.localeCompare(a.startsAt))
    .slice(0, 5)
    .map(appointmentFromBooking);
  return {
    ...data,
    hasUnreadNotifications,
    income,
    today: {
      total: todays.length,
      pending: todays.filter((booking) => ["checkout", "confirmed", "in_progress"].includes(booking.status)).length,
      completed: todays.filter((booking) => booking.status === "completed").length,
      cancelled: todays.filter((booking) => booking.status === "cancelled" || booking.status === "no_show").length,
    },
    latestAppointments: latest,
  };
}

function payload(): DashboardData {
  const serverTime = scenarioNow().toISOString();
  const session = readJson("session", guestSession());
  const detail = findBusinessDetail(session.businessId || base.business.id);
  const access = detail ? businessAccess(detail, session) : { owner: false, staff: [], allowed: false };
  if (!access.allowed || !detail) throw new Error("dashboard:forbidden");
  const business: DashboardData["business"] = {
    ...base.business,
    id: detail.id,
    name: detail.name,
    category: detail.category,
    status: detail.status ?? base.business.status,
    rating: detail.rating,
    reviewCount: detail.reviewCount,
    coverUrl: detail.gallery.coverUrl,
    logoUrl: detail.logoUrl,
  };
  const data: DashboardData = {
    ...base,
    business,
    serverTime,
    latestAppointments: [],
  };
  if (readScenario() === "empty") {
    return {
      ...data,
      hasUnreadNotifications: false,
      income: dashboardIncome([], serverTime),
      today: { total: 0, pending: 0, completed: 0, cancelled: 0 },
      latestAppointments: [],
    };
  }

  const allBookings = businessBookings(detail, readBookings()) as Booking[];
  const ownStaffIds = new Set(access.staff.map((member) => member.id));
  const visibleBookings = session.role === "staff"
    ? allBookings.filter((booking) => booking.staffId != null && ownStaffIds.has(booking.staffId))
    : allBookings;
  const financeBookings = session.role === "staff"
    ? []
    : allBookings.filter((booking) => booking.businessId === detail.id);
  const entries = session.role === "staff"
    ? []
    : ensureLedgerForBookings(financeBookings)
      .filter((entry) => entry.businessId === detail.id);
  return fromBookings(
    data,
    visibleBookings,
    dashboardIncome(entries, serverTime),
    session.role === "staff" ? false : data.hasUnreadNotifications,
  );
}

export const mockDashboardService: DashboardService = {
  getDashboard(): MaybePromise<DashboardData> {
    if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
    if (readScenario() === "slow") return scenarioDelay().then(payload);
    return payload();
  },
};
