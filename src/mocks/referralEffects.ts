import { referralSettingsFor } from "@/lib/referral";
import { paidDepositAmount } from "@/lib/booking";
import { readPolicy } from "./policyStore";
import { qualifyInvitee, restoreCouponForBooking } from "./referralStore";
import type { Booking } from "@/types/models";

/**
 * REF-2 side effects of a booking transition (D138), shared by the customer,
 * business-management, and admin booking flows so every entry point behaves
 * identically:
 * - completion of an online booking qualifies the customer's pending
 *   referral (and mints at most one coupon for an eligible referrer);
 * - a cancelled/no-show coupon booking whose customer was fully refunded
 *   restores the coupon; any retained amount keeps it used up.
 */
export function applyReferralBookingEffects(previous: Booking, updated: Booking, nowIso: string): void {
  if (updated.status === "completed" && previous.status !== "completed") {
    if (updated.source === "online") {
      qualifyInvitee(updated.customerId, updated.id, referralSettingsFor(readPolicy()), nowIso);
    }
    return;
  }
  if ((updated.status === "cancelled" || updated.status === "no_show") && updated.referralCouponId) {
    const refunded = updated.refundedAmount ?? 0;
    if (refunded >= paidDepositAmount(updated)) restoreCouponForBooking(updated.id, nowIso);
  }
}
