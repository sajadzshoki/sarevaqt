import { businessStatus } from "@/lib/businessStatus";
import type { AdminUser, Booking, BusinessDetail, FinanceData } from "@/types/models";

export type AdminMetric = "bookings" | "revenue" | "fee" | "businesses" | "users";

export interface AdminReportRange { from: string; to: string }

export interface AdminReportPoint {
  date: string;
  bookings: number;
  revenue: number;
  fee: number;
  /** End-of-day live balances, matching the cumulative account cards. */
  businesses: number;
  users: number;
}

export interface AdminReportMetric {
  value: number;
  previous: number;
  change: number;
  series: number[];
  previousSeries: number[];
}

const dayFormatter = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" });

export function adminDayKey(value: string | Date): string {
  return dayFormatter.format(typeof value === "string" ? new Date(value) : value);
}

export function adminDayShift(day: string, amount: number): string {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function adminRange(days = 30, end = adminDayKey(new Date())): AdminReportRange {
  return { from: adminDayShift(end, -(days - 1)), to: end };
}

export function adminPreviousRange(range: AdminReportRange): AdminReportRange {
  const days = Math.round((new Date(`${range.to}T00:00:00Z`).getTime() - new Date(`${range.from}T00:00:00Z`).getTime()) / 86_400_000) + 1;
  return { from: adminDayShift(range.from, -days), to: adminDayShift(range.from, -1) };
}

function inRange(value: string, range: AdminReportRange): boolean {
  const day = adminDayKey(value);
  return day >= range.from && day <= range.to;
}

function sumMetric(entries: FinanceData["entries"], range: AdminReportRange, metric: "revenue" | "fee"): number {
  return entries.filter((entry) => inRange(entry.createdAt, range)).reduce((total, entry) => {
    if (entry.status !== "settled") return total;
    if (metric === "revenue" && entry.type === "online_payment") return total + Math.max(0, entry.amount);
    if (metric === "revenue" && entry.type === "refund") return total + Math.min(0, entry.amount);
    if (metric === "fee" && entry.type === "commission") return total + Math.max(0, -entry.amount);
    if (metric === "fee" && entry.type === "commission_reversal") return total - Math.max(0, entry.amount);
    return total;
  }, 0);
}

function change(current: number, previous: number): number {
  if (previous === 0) return current === 0 ? 0 : 100;
  return ((current - previous) / previous) * 100;
}

function dates(range: AdminReportRange): string[] {
  const result: string[] = [];
  let cursor = range.from;
  while (cursor <= range.to) {
    result.push(cursor);
    cursor = adminDayShift(cursor, 1);
  }
  return result;
}

function cumulativeSeries(
  rows: readonly { createdAt?: string }[],
  days: readonly string[],
): number[] {
  // Undated legacy rows are live from the beginning of the reporting window.
  return days.map((date) => rows.filter((row) => !row.createdAt || adminDayKey(row.createdAt) <= date).length);
}

function liveBusinesses(businesses: readonly BusinessDetail[]): BusinessDetail[] {
  return businesses.filter((business) => businessStatus(business.status) === "approved");
}

function liveUsers(users: readonly AdminUser[]): AdminUser[] {
  return users.filter((user) => user.active !== false && (user.role === "customer" || user.role === "staff"));
}

export function buildAdminReport({
  bookings,
  finance,
  range,
  businesses = [],
  users = [],
}: {
  bookings: Booking[];
  finance: FinanceData;
  range: AdminReportRange;
  businesses?: BusinessDetail[];
  users?: AdminUser[];
}): {
  range: AdminReportRange;
  previousRange: AdminReportRange;
  currentBookings: Booking[];
  metrics: Record<AdminMetric, AdminReportMetric>;
  points: AdminReportPoint[];
  statusCounts: Record<Booking["status"], number>;
} {
  const previousRange = adminPreviousRange(range);
  // Like the reference report, bookings are reporting events at creation time;
  // appointment start time is a separate attribute and must not move the total.
  const currentBookings = bookings.filter((booking) => inRange(booking.createdAt, range));
  const previousBookings = bookings.filter((booking) => inRange(booking.createdAt, previousRange));
  const approvedBusinesses = liveBusinesses(businesses);
  const activeUsers = liveUsers(users);
  const days = dates(range);
  const previousDays = dates(previousRange);
  const currentBusinessSeries = cumulativeSeries(approvedBusinesses, days);
  const previousBusinessSeries = cumulativeSeries(approvedBusinesses, previousDays);
  const currentUserSeries = cumulativeSeries(activeUsers, days);
  const previousUserSeries = cumulativeSeries(activeUsers, previousDays);
  const points = days.map((date, index) => ({
    date,
    bookings: currentBookings.filter((booking) => adminDayKey(booking.createdAt) === date).length,
    revenue: sumMetric(finance.entries, { from: date, to: date }, "revenue"),
    fee: sumMetric(finance.entries, { from: date, to: date }, "fee"),
    businesses: currentBusinessSeries[index] ?? 0,
    users: currentUserSeries[index] ?? 0,
  }));
  const previousPoints = previousDays.map((date, index) => ({
    date,
    bookings: previousBookings.filter((booking) => adminDayKey(booking.createdAt) === date).length,
    revenue: sumMetric(finance.entries, { from: date, to: date }, "revenue"),
    fee: sumMetric(finance.entries, { from: date, to: date }, "fee"),
    businesses: previousBusinessSeries[index] ?? 0,
    users: previousUserSeries[index] ?? 0,
  }));
  const metric = (key: AdminMetric): AdminReportMetric => {
    if (key === "businesses" || key === "users") {
      const series = points.map((point) => point[key]);
      const previousSeries = previousPoints.map((point) => point[key]);
      const value = series.at(-1) ?? 0;
      const previous = previousSeries.at(-1) ?? 0;
      return { value, previous, change: change(value, previous), series, previousSeries };
    }
    const value = key === "bookings" ? currentBookings.length : sumMetric(finance.entries, range, key);
    const previous = key === "bookings" ? previousBookings.length : sumMetric(finance.entries, previousRange, key);
    return {
      value,
      previous,
      change: change(value, previous),
      series: points.map((point) => point[key]),
      previousSeries: previousPoints.map((point) => point[key]),
    };
  };
  const statusCounts = {} as Record<Booking["status"], number>;
  for (const status of ["checkout", "confirmed", "in_progress", "completed", "cancelled", "no_show"] as const) {
    statusCounts[status] = currentBookings.filter((booking) => booking.status === status).length;
  }
  return { range, previousRange, currentBookings, metrics: { bookings: metric("bookings"), revenue: metric("revenue"), fee: metric("fee"), businesses: metric("businesses"), users: metric("users") }, points, statusCounts };
}
