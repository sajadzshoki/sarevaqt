import { commissionForAmount, commissionForBooking, paidDepositAmount } from "./booking";
import type { Booking, DashboardData, FinanceData, FinancePeriod, LedgerEntry } from "@/types/models";

function entry(
  booking: Booking,
  event: "payment" | "refund",
  type: LedgerEntry["type"],
  amount: number,
  createdAt: string,
): LedgerEntry {
  return {
    id: `${booking.id}:${event}:${type}`,
    bookingId: booking.id,
    businessId: booking.businessId,
    type,
    amount,
    status: "settled",
    createdAt,
  };
}

/**
 * Record a successful aggregate deposit payment and its commission allocation.
 * Coupon bookings (D138): the customer pays deposit minus discount, the
 * business share and commission stay on the full deposit, and the platform
 * subsidy is its own append-only entry so the negative net stays visible.
 */
export function paymentLedgerEntries(booking: Booking, createdAt: string): LedgerEntry[] {
  const deposit = Math.max(0, booking.depositAmount);
  if (deposit === 0) return [];
  const discount = Math.max(0, booking.referralDiscountAmount ?? 0);
  const commission = commissionForBooking(booking);
  const entries = [
    entry(booking, "payment", "online_payment", deposit - discount, createdAt),
    entry(booking, "payment", "commission", -commission, createdAt),
    entry(booking, "payment", "business_share", deposit - commission, createdAt),
  ];
  if (discount > 0) entries.push(entry(booking, "payment", "referral_subsidy", -discount, createdAt));
  return entries;
}

/**
 * Reverse commission proportionally when part of the aggregate deposit is refunded.
 * Coupon bookings (D138): the refund basis is the amount actually paid, any
 * retained amount is shared on the retained basis only, and the payment-time
 * subsidy is fully reversed so no platform subsidy remains.
 */
/**
 * Manual-booking revenue entry (D146): the full price is recorded for the
 * owner's statistics only. Its dedicated type keeps it out of commission,
 * business share and settlement eligibility forever.
 */
export function manualBookingEntry(booking: Booking, createdAt: string): LedgerEntry {
  return {
    id: `manual-booking:${booking.id}`,
    bookingId: booking.id,
    businessId: booking.businessId,
    type: "manual_booking",
    amount: booking.totalPrice,
    status: "settled",
    createdAt,
  };
}

export function refundLedgerEntries(booking: Booking, refundedAmount: number, createdAt: string): LedgerEntry[] {
  // Manual bookings never took an online deposit, so cancellation only
  // reverses their statistics entry (D146).
  if (booking.source === "manual") {
    if (booking.status !== "cancelled" || booking.totalPrice <= 0) return [];
    return [{
      id: `manual-booking-cancel:${booking.id}`,
      bookingId: booking.id,
      businessId: booking.businessId,
      type: "manual_booking",
      amount: -booking.totalPrice,
      status: "settled",
      createdAt,
    }];
  }
  const discount = Math.max(0, booking.referralDiscountAmount ?? 0);
  if (discount > 0) {
    const paid = paidDepositAmount(booking);
    const refund = Math.min(paid, Math.max(0, Math.round(refundedAmount)));
    const retained = paid - refund;
    const grossCommission = commissionForBooking(booking);
    const netCommission = commissionForAmount(retained, booking.commissionRate);
    const entries: LedgerEntry[] = [];
    if (refund > 0) entries.push(entry(booking, "refund", "refund", -refund, createdAt));
    const reversal = grossCommission - netCommission;
    if (reversal !== 0) entries.push(entry(booking, "refund", "commission_reversal", reversal, createdAt));
    const shareAdjustment = (retained - netCommission) - (booking.depositAmount - grossCommission);
    if (shareAdjustment !== 0) entries.push(entry(booking, "refund", "business_share", shareAdjustment, createdAt));
    entries.push(entry(booking, "refund", "referral_subsidy", discount, createdAt));
    return entries;
  }
  const refund = Math.min(Math.max(0, booking.depositAmount), Math.max(0, Math.round(refundedAmount)));
  if (refund === 0) return [];
  const grossCommission = commissionForBooking(booking);
  const netCommission = commissionForBooking(booking, refund);
  const reversal = Math.max(0, grossCommission - netCommission);
  return [
    entry(booking, "refund", "refund", -refund, createdAt),
    entry(booking, "refund", "commission_reversal", reversal, createdAt),
    entry(booking, "refund", "business_share", reversal - refund, createdAt),
  ];
}

const monthFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Tehran",
  year: "numeric",
  month: "2-digit",
});

function monthKey(value: string): string {
  const parts = monthFormatter.formatToParts(new Date(value));
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  return year && month ? `${year}-${month}` : "";
}

/** Summarize signed ledger events; business_share entries are the net allocation memo. */
export function summarizeLedger(
  entries: readonly LedgerEntry[],
  serverTime: string,
  period: FinancePeriod = "month",
): FinanceData {
  const currentMonth = monthKey(serverTime);
  const visible = entries.filter((item) => period === "all" || monthKey(item.createdAt) === currentMonth);
  let onlinePayments = 0;
  let grossCommission = 0;
  let commissionReversed = 0;
  let refunds = 0;
  let packageSales = 0;
  let businessShare = 0;
  let referralSubsidy = 0;
  let manualBookings = 0;
  for (const item of visible) {
    if (item.status !== "settled") continue;
    if (item.type === "online_payment") onlinePayments += Math.max(0, item.amount);
    if (item.type === "commission") grossCommission += Math.max(0, -item.amount);
    if (item.type === "commission_reversal") commissionReversed += Math.max(0, item.amount);
    if (item.type === "refund") refunds += Math.max(0, -item.amount);
    if (item.type === "package_sale") packageSales += Math.abs(item.amount);
    if (item.type === "business_share") businessShare += item.amount;
    if (item.type === "referral_subsidy") referralSubsidy += item.amount;
    if (item.type === "manual_booking") manualBookings += item.amount;
  }
  const commission = Math.max(0, grossCommission - commissionReversed);
  return {
    serverTime,
    period,
    onlinePayments,
    grossCommission,
    commissionReversed,
    commission,
    referralSubsidy,
    netCommission: commission + referralSubsidy,
    refunds,
    packageSales,
    businessShare,
    manualBookings,
    entries: [...visible].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}

function shiftMonth(key: string, offset: number): string {
  const [year, month] = key.split("-").map(Number);
  if (!year || !month) return key;
  const date = new Date(Date.UTC(year, month - 1 + offset, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Owner income is the business's settled share, not platform commission or static fixture data. */
export function dashboardIncome(
  entries: readonly LedgerEntry[],
  serverTime: string,
): DashboardData["income"] {
  const currentMonth = monthKey(serverTime);
  const months = Array.from({ length: 7 }, (_, index) => shiftMonth(currentMonth, index - 6));
  const totals = new Map(months.map((key) => [key, 0]));
  for (const item of entries) {
    if (item.status !== "settled" || item.type !== "business_share") continue;
    const key = monthKey(item.createdAt);
    if (totals.has(key)) totals.set(key, (totals.get(key) ?? 0) + item.amount);
  }
  const amount = totals.get(currentMonth) ?? 0;
  const previous = totals.get(shiftMonth(currentMonth, -1)) ?? 0;
  const growthPercent = previous === 0
    ? amount === 0 ? 0 : 100
    : Math.round(((amount - previous) / Math.abs(previous)) * 100);
  const hasVisibleFinance = entries.some((item) =>
    item.status === "settled" && item.type === "business_share" && totals.has(monthKey(item.createdAt)));
  return {
    amount,
    growthPercent,
    monthlySeries: hasVisibleFinance ? months.map((key) => totals.get(key) ?? 0) : [],
  };
}
