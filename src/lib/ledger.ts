import { commissionForBooking } from "./booking";
import type { Booking, FinanceData, FinancePeriod, LedgerEntry } from "@/types/models";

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

/** Record a successful aggregate deposit payment and its commission allocation. */
export function paymentLedgerEntries(booking: Booking, createdAt: string): LedgerEntry[] {
  const deposit = Math.max(0, booking.depositAmount);
  if (deposit === 0) return [];
  const commission = commissionForBooking(booking);
  return [
    entry(booking, "payment", "online_payment", deposit, createdAt),
    entry(booking, "payment", "commission", -commission, createdAt),
    entry(booking, "payment", "business_share", deposit - commission, createdAt),
  ];
}

/** Reverse commission proportionally when part of the aggregate deposit is refunded. */
export function refundLedgerEntries(booking: Booking, refundedAmount: number, createdAt: string): LedgerEntry[] {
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
  for (const item of visible) {
    if (item.status !== "settled") continue;
    if (item.type === "online_payment") onlinePayments += Math.max(0, item.amount);
    if (item.type === "commission") grossCommission += Math.max(0, -item.amount);
    if (item.type === "commission_reversal") commissionReversed += Math.max(0, item.amount);
    if (item.type === "refund") refunds += Math.max(0, -item.amount);
    if (item.type === "package_sale") packageSales += Math.abs(item.amount);
    if (item.type === "business_share") businessShare += item.amount;
  }
  return {
    serverTime,
    period,
    onlinePayments,
    grossCommission,
    commissionReversed,
    commission: Math.max(0, grossCommission - commissionReversed),
    refunds,
    packageSales,
    businessShare,
    entries: [...visible].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}
