import { t, type MessageKey } from "@/i18n";

const messages: Record<string, MessageKey> = {
  invalid_user: "admin.errors.invalid_user",
  phone_exists: "admin.errors.phone_exists",
  invalid_business: "admin.errors.invalid_business",
  invalid_admin: "admin.errors.invalid_admin",
  invalid_policy: "admin.errors.invalid_policy",
  invalid_settlement: "admin.errors.invalid_settlement",
  no_eligible_settlement: "admin.errors.no_eligible_settlement",
  already_reversed: "admin.errors.already_reversed",
  invalid_banner: "admin.errors.invalid_banner",
  invalid_announcement: "admin.errors.invalid_announcement",
  invalid_booking: "admin.errors.invalid_booking",
  invalid_phone: "admin.errors.invalid_phone",
  invalid_staff: "admin.errors.invalid_staff",
  review_reason_required: "admin.errors.review_reason_required",
  slot_unavailable: "admin.errors.slot_unavailable",
  last_super_admin: "admin.errors.last_super_admin",
  self_protected: "admin.errors.self_protected",
  forbidden: "admin.errors.forbidden",
  not_found: "admin.errors.not_found",
  limit_below_used: "admin.campaigns.limitBelowUsed",
  limit_reached: "admin.campaigns.limitReached",
  not_eligible: "admin.campaigns.notEligible",
  customer_required: "admin.campaigns.customerRequired",
  "campaign:inactive": "admin.campaigns.inactiveError",
  "package:inactive": "admin.packages.assignmentError",
  invalid_limit: "admin.packages.invalidLimit",
  idempotency_conflict: "admin.packages.assignmentError",
};

/** Service error codes → Persian admin copy; unknown codes fall back to the generic error. */
export function adminErrorMessage(reason: unknown): string {
  const code = reason instanceof Error ? reason.message : "";
  const key = Object.keys(messages).find((item) => code.includes(item));
  return key ? t(messages[key]!) : t("admin.common.error");
}
