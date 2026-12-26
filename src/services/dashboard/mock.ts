import dashboardJson from "@/mocks/dashboard.json";
import { findBusinessDetail } from "@/mocks/businessDirectory";
import { readBookings } from "@/mocks/bookingStore";
import { readJson } from "@/mocks/store";
import { readScenario, scenarioDelay, scenarioNow } from "@/mocks/scenario";
import { businessAccess, businessBookings } from "@/lib/businessAccess";
import { tehranDayKey } from "@/lib/booking";
import type { Appointment, Booking, DashboardData } from "@/types/models";
import type { DashboardService, MaybePromise } from "../types";
import { guestSession } from "../session/defaults";

const base = dashboardJson as DashboardData;
const dayKeyFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" });

/** Moves a seeded timestamp onto the scenario's "today" (Asia/Tehran), keeping its time. */
function onToday(seededIso: string, serverTime: string): string {
  const day = dayKeyFormat.format(new Date(serverTime));
  return `${day}T${seededIso.slice(11, 19)}+03:30`;
}

function emptyIncome(data: DashboardData): DashboardData["income"] {
  return { ...data.income, amount: 0, growthPercent: 0, monthlySeries: [] };
}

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
  hasUnreadNotifications = data.hasUnreadNotifications,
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
  // "Today" comes from the payload's serverTime (D12); the dev panel can pin it.
  const serverTime = scenarioNow().toISOString();
  const session = readJson("session", guestSession());
  const detail = findBusinessDetail(session.businessId || base.business.id);
  const access = detail ? businessAccess(detail, session) : { owner: false, staff: [], allowed: false };
  if (!access.allowed) throw new Error("dashboard:forbidden");
  const business = detail ? {
    ...base.business,
    id: detail.id,
    name: detail.name,
    category: detail.category,
    status: detail.status ?? base.business.status,
    rating: detail.rating,
    reviewCount: detail.reviewCount,
    coverUrl: detail.gallery.coverUrl,
  } : base.business;
  const data: DashboardData = {
    ...base,
    business,
    serverTime,
    latestAppointments: base.latestAppointments.map((appointment) => ({
      ...appointment,
      startsAt: onToday(appointment.startsAt, serverTime),
    })),
  };

  // A persisted booking collection is the source of truth after a management action.
  // Keep the original fixture for untouched owner previews; customer screens use other services.
  const stored = readJson<Booking[] | null>("bookings", null);
  const hasStoredBookings = Array.isArray(stored);
  if (detail && detail.id !== base.business.id && !hasStoredBookings) {
    return fromBookings(data, [], emptyIncome(data), false);
  }
  if (session.role === "staff" && detail) {
    const ownStaffIds = new Set(access.staff.map((member) => member.id));
    const bookings = businessBookings(detail, Array.isArray(stored) ? stored : readBookings()) as Booking[];
    return fromBookings(
      data,
      bookings.filter((booking) => booking.businessId === detail.id
        && booking.staffId != null && ownStaffIds.has(booking.staffId)),
      emptyIncome(data),
      false,
    );
  }
  if ((session.role === "business" || session.role === "admin") && access.owner && detail && hasStoredBookings) {
    return fromBookings(data, businessBookings(detail, stored ?? []) as Booking[], data.income);
  }
  if (readScenario() === "empty") {
    return {
      ...data,
      hasUnreadNotifications: false,
      income: emptyIncome(data),
      today: { total: 0, pending: 0, completed: 0, cancelled: 0 },
      latestAppointments: [],
    };
  }
  return data;
}

export const mockDashboardService: DashboardService = {
  getDashboard(): MaybePromise<DashboardData> {
    if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
    if (readScenario() === "slow") return scenarioDelay().then(payload);
    return payload();
  },
};
