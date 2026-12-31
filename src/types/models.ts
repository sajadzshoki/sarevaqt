/**
 * Entity types shared by services, composables and the UI.
 * Shaped like the future API responses; see docs/data-model.md.
 */

export type CategoryIcon = "grid" | "barbell" | "scissors" | "heart" | "car";

export type ContentSlug = "about" | "terms" | "privacy";

export interface ContentPage {
  id: string;
  slug: ContentSlug;
  title: string;
  markdown: string;
  updatedAt: string;
}

export interface SupportFaqItem {
  id: string;
  question: string;
  answer: string;
}

/** Customer-facing support content; both fields are editable by an administrator. */
export interface SupportContent {
  phone: string;
  items: SupportFaqItem[];
}

export type StorePlatform = "myket" | "bazaar";

export interface AppVersion {
  id: string;
  versionCode: number;
  versionName: string;
  releaseNotesMarkdown: string;
  platform: StorePlatform;
  storeUrl: string;
  mandatory: boolean;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReleaseRuntime {
  platform: StorePlatform | null;
  versionCode: number | null;
  native: boolean;
  simulated: boolean;
  canCheckUpdate: boolean;
}

export type FeedbackStatus = "new" | "reviewed" | "done";

export interface FeedbackCategory {
  id: string;
  name: string;
  active: boolean;
}

export interface FeedbackItem {
  id: string;
  userId: string;
  userName: string;
  userPhone: string;
  categoryId: string;
  description: string;
  status: FeedbackStatus;
  /** Admin-only; customer create/read projections omit this field. */
  internalNote?: string;
  createdAt: string;
  updatedAt: string;
}

export type CategoryTone = "violet" | "health" | "amber" | "teal" | "blue" | "rose";

export interface Category {
  id: string;
  name: string;
  icon: CategoryIcon;
  /** Transparent category artwork; legacy records fall back to the project PNG. */
  imageUrl?: string;
  active?: boolean;
  /** Zero-based display order; legacy records are normalized by the mock store. */
  sortOrder?: number;
  /** False hides only the Home tile; Search keeps the category available. */
  showOnHome?: boolean;
  tone?: CategoryTone;
}

export type BusinessMode = "booking" | "showcase";
export type OnboardingRole = "customer" | "business";

export interface DiscoveryFilters {
  cityId: string;
  /** Optional zero-based page offset; omitted means the first page. */
  offset?: number;
  /** Optional page size; omitted means the default page size. */
  limit?: number;
  neighborhoodId?: string;
  query?: string;
  categoryId?: string;
  /** New explicit mode; `onlineBooking` remains for legacy API/URL clients. */
  mode?: BusinessMode;
  onlineBooking?: boolean;
  minRating?: number;
  minReviews?: number;
  verified?: boolean;
  open?: boolean;
  amenities?: AmenityKey[];
  sort?: "rating" | "distance";
  lat?: number;
  lng?: number;
}

export interface DiscoveryResult {
  categories: Category[];
  neighborhoods: Neighborhood[];
  businesses: BusinessSummary[];
  /** Present for paginated responses; older API payloads may omit them. */
  total?: number;
  offset?: number;
  limit?: number;
  hasMore?: boolean;
}

export interface BusinessSummary {
  id: string;
  name: string;
  coverUrl: string;
  /** Public business identity; omitted when no logo has been uploaded. */
  logoUrl?: string;
  rating: number;
  reviewCount?: number;
  distanceKm: number;
  isFavorite: boolean;
  categoryId?: string;
  neighborhoodId?: string;
  /** Public city scope; approximate map fields are derived separately. */
  cityId?: string;
  /** Optional city/neighborhood centers used only to derive the public map point. */
  cityLat?: number | null;
  cityLng?: number | null;
  neighborhoodLat?: number | null;
  neighborhoodLng?: number | null;
  /** Deterministic neighborhood-level position for the public nearest map. */
  mapLat?: number;
  mapLng?: number;
  /** Older API payloads may omit mode; the UI treats them as booking. */
  mode?: BusinessMode;
  isVerified?: boolean;
  isOpen?: boolean;
  /** Public service names used for the compact card preview. */
  serviceNames?: string[];
  amenities?: AmenityKey[];
  lat?: number;
  lng?: number;
  /** Present when a detail page exists for this business. */
  hasDetail?: boolean;
}

export interface HomeData {
  city: { id: string; name: string };
  hasUnreadNotifications: boolean;
  categories: Category[];
  /** Null when the admin has deactivated the Home promo banner. */
  promotion: { id: string; discountPercent: number; subtitle: string; imageUrl: string } | null;
  nearbyBusinesses: BusinessSummary[];
}

export type AmenityKey = "online_booking" | "card_payment" | "refreshments" | "wifi" | "parking";

export type PaymentMode = "none" | "deposit";
export type DepositKind = "percent" | "fixed";

export interface Service {
  id: string;
  businessId?: string;
  name: string;
  /** Optional in the showcase catalog; required for booking entry. */
  durationMinutes?: number;
  /** Integer Toman; optional in the showcase catalog. */
  price?: number;
  imageUrl?: string;
  paymentMode?: PaymentMode;
  depositKind?: DepositKind;
  /** Percent or fixed Toman; never greater than the service price. */
  depositValue?: number;
  /** Booking entry considers only active services (BIZ-19). */
  active?: boolean;
}

export interface CancellationPolicy {
  freeWindowHours: number;
  depositRefundPercent: number;
  noShowRefundPercent: number;
}

export interface PlatformPolicy {
  cancellationFreeHours: number;
  depositRefundPercent: number;
  noShowRefundPercent: number;
  commissionRateDefault: number;
  depositMinPercent: number;
  depositMaxPercent: number;
  depositMinFixed: number;
  depositMaxFixed: number;
  /** Require at least one registration document before admin review; off by default. */
  businessDocumentRequired: boolean;
  /** Minutes a deposit checkout holds its booking resource before release; seed default is 10. */
  paymentHoldMinutes: number;
  /** Referral rewards master switch (REF-2, D138); absent on legacy policies means on. */
  referralRewardsEnabled?: boolean;
  /** Founding-business program switch (D144); absent on legacy policies means on. */
  foundingEnabled?: boolean;
  /** Founding places per category; default 100. Lowering never removes founders. */
  foundingLimitPerCategory?: number;
  /** Deposit discount percent granted by a referral coupon; default 20. */
  referralDiscountPercent?: number;
  /** Qualified invites needed to mint one coupon; default 2. */
  referralRequiredInvites?: number;
  /** Maximum coupons ever issued per user; default 1. */
  referralMaxCouponsPerUser?: number;
  /** Optional discount cap in Toman; null/absent means uncapped. */
  referralMaxDiscountAmount?: number | null;
  /** Cap the discount at the booking commission amount; default off. */
  referralLimitToCommission?: boolean;
}

export interface BusinessDocument {
  id: string;
  kind: "license" | "other";
  name: string;
  /** Local data URL in mock mode; the API receives the uploaded document reference. */
  dataUrl: string;
  createdAt?: string;
}

export interface BusinessReview {
  id: string;
  businessId: string;
  customerId?: string;
  customerName: string;
  customerAvatarUrl?: string;
  bookingId?: string;
  source: "booking" | "manual_customer";
  rating: number;
  text: string;
  createdAt: string;
  /** Moderation state set by an administrator; hidden reviews leave public lists. */
  hidden?: boolean;
  hiddenReason?: string;
}

export interface ScheduleRule {
  id: string;
  businessId?: string;
  staffId?: string;
  /** 0=Saturday, matching the product convention. */
  weekday: number;
  startMinute: number;
  endMinute: number;
  active: boolean;
}

/** A break is contained in one active working window and cannot overlap another break. */
export interface ScheduleBreak {
  id: string;
  weekday: number;
  startMinute: number;
  endMinute: number;
  active: boolean;
}

export type BookingStatus = "checkout" | "confirmed" | "in_progress" | "completed" | "cancelled" | "no_show";

export interface ModeBooking {
  id: string;
  businessId?: string;
  customerId?: string;
  serviceId?: string;
  staffId?: string;
  startsAt: string;
  endsAt: string;
  status: BookingStatus;
  source: "online" | "manual";
  /** Optional on legacy ModeBooking records; full Booking records always persist it. */
  createdAt?: string;
  /** Explicit checkout release instant; absent legacy holds use createdAt + policy duration. */
  paymentExpiresAt?: string;
}

export interface BookingItem {
  serviceId: string;
  serviceName: string;
  /** Immutable service data at booking time; later service edits do not change it. */
  serviceSnapshot: Service;
  durationMinutes: number;
  /** Integer Toman snapshots. */
  servicePrice: number;
  depositAmount: number;
  balanceDueAtBusiness: number;
}

export interface Booking extends ModeBooking {
  businessId: string;
  customerId: string;
  /** Ordered service ids; the first id is also retained in legacy `serviceId`. */
  serviceIds: string[];
  /** One snapshot per consecutive service, in selection order. */
  items: BookingItem[];
  staffId?: string;
  /** Legacy first-item display fields, retained for old saved bookings and API consumers. */
  serviceName: string;
  businessName: string;
  businessCoverUrl: string;
  /** Customer snapshots let business management show phone/walk-in bookings. */
  customerName?: string;
  customerPhone?: string;
  customerAvatarUrl?: string;
  serviceSnapshot: Service;
  /** Legacy first-item price; use `totalPrice` for the aggregate. */
  servicePrice: number;
  /** Aggregate booking totals in integer Toman/minutes. */
  totalDurationMinutes: number;
  totalPrice: number;
  depositAmount: number;
  paidTotal: number;
  balanceDueAtBusiness: number;
  createdAt: string;
  cancellationPolicy: CancellationPolicy;
  commissionRate: number;
  cancelledBy?: "customer" | "business" | "staff";
  refundedAmount?: number;
  /** Referral coupon attached at creation (REF-2, D138); absent on ordinary bookings. */
  referralCouponId?: string;
  /** Discount in Toman subtracted from the deposit the customer actually paid. */
  referralDiscountAmount?: number;
  /** Coupon terms snapshot frozen on the booking at creation time. */
  referralSnapshot?: ReferralRewardSnapshot;
}

export interface Payment {
  id: string;
  bookingId: string;
  /** The online deposit only, never the service balance. */
  amount: number;
  kind: "deposit";
  status: "pending" | "succeeded" | "failed";
  paidAt?: string;
}

export interface BookingSlot {
  id: string;
  startsAt: string;
  endsAt: string;
  staffId?: string;
}

export interface BookingDay {
  /** Tehran calendar day as YYYY-MM-DD; Jalali formatting happens in the UI. */
  date: string;
  available: boolean;
  reason?: "closed" | "full";
  slotCount: number;
}

export interface BookingAvailability {
  serverTime: string;
  horizonDays: number;
  /** Requested date, or the first available day when no valid date was requested. */
  date: string | null;
  days: BookingDay[];
  slots: BookingSlot[];
  /** Future occupied intervals for disabled, labeled customer cells; breaks are omitted. */
  takenSlots: BookingSlot[];
}

export type LedgerType = "online_payment" | "commission" | "commission_reversal" | "business_share" | "refund" | "package_sale" | "referral_subsidy" | "manual_booking";

export interface LedgerEntry {
  id: string;
  bookingId?: string;
  businessId: string;
  packageId?: string;
  type: LedgerType;
  /** Signed integer Toman from the business ledger's point of view. */
  amount: number;
  status: "pending" | "settled";
  createdAt: string;
}

export type FinancePeriod = "month" | "all";

export interface FinanceData {
  serverTime: string;
  period: FinancePeriod;
  /** Positive online deposits received. */
  onlinePayments: number;
  /** Positive package-sale reporting total (absolute value), separate from booking commission. */
  packageSales: number;
  /** Gross commission before proportional reversals. */
  grossCommission: number;
  /** Positive commission returned because deposit was refunded. */
  commissionReversed: number;
  /** Net platform commission: gross commission minus reversals. */
  commission: number;
  /** Signed referral subsidy total (negative = platform-funded discounts, REF-2). */
  referralSubsidy: number;
  /** Commission after referral subsidy; may be negative when discounts exceed commission. */
  netCommission: number;
  /** Positive refunded deposit amount. */
  refunds: number;
  /** Net deposit retained by the business, including refund adjustments. */
  businessShare: number;
  /** Manual-booking revenue recorded for statistics only (D146); never settlement-eligible. */
  manualBookings: number;
  entries: LedgerEntry[];
}

export interface SettlementRecord {
  id: string;
  businessId: string;
  /** Complete booking groups are settled together; package sales are never included. */
  ledgerEntryIds: string[];
  /** Positive retained deposit minus net commission, integer Toman. */
  amount: number;
  /** Date chosen by the admin for the external bank payment. */
  settlementDate: string;
  bankReference: string;
  note?: string;
  createdAt: string;
  createdBy: string;
}

export interface SettlementReversalRecord {
  id: string;
  settlementId: string;
  reason: string;
  createdAt: string;
  createdBy: string;
}

export interface SettlementEligibleRow {
  ledgerEntryId: string;
  bookingId: string;
  businessId: string;
  bookingStatus: BookingStatus;
  amount: number;
  createdAt: string;
}

export interface SettlementHistoryItem {
  settlement: SettlementRecord;
  reversal?: SettlementReversalRecord;
  status: "settled" | "reversed";
}

/** Where settlement money goes, chosen by the business in its request (D143). */
export type PayoutMethod = "card" | "iban";

export interface SettlementRequest {
  id: string;
  businessId: string;
  method: PayoutMethod;
  /** Normalized destination: 16 card digits, or IR-prefixed IBAN. */
  destination: string;
  /** Eligible total snapshot frozen when the request was submitted. */
  amount: number;
  status: "pending" | "fulfilled";
  /** Settlement record that fulfilled this request, once recorded by an admin. */
  settlementId?: string;
  createdAt: string;
}

export interface SettlementData {
  businessId: string;
  businessName: string;
  eligibleRows: SettlementEligibleRow[];
  eligibleTotal: number;
  /** Latest unfulfilled payout request, if the business has one open (D143). */
  pendingRequest: SettlementRequest | null;
  history: SettlementHistoryItem[];
}

export interface AdminSettlementOverview {
  businesses: SettlementData[];
  totalEligible: number;
}

export interface AdminActivityEntry {
  id: string;
  actorId: string;
  actorName: string;
  section: string;
  action: string;
  subjectId: string;
  subjectName: string;
  createdAt: string;
  metadata?: Record<string, string>;
}

export interface PaymentResult {
  payment: Payment;
  booking: Booking;
}

export interface CancellationResult {
  booking: Booking;
  refundedAmount: number;
  /** Refund and proportional commission-reversal entries written by this cancellation. */
  ledger: LedgerEntry[];
}

export interface BusinessDetail {
  id: string;
  /** The business's own immutable referral code (REF-1). */
  referralCode?: string;
  name: string;
  /** Public logo; null is the persisted cleared value for seeded overrides. */
  logoUrl?: string | null;
  category: string;
  isVerified: boolean;
  rating: number;
  reviewCount: number;
  address: string;
  distanceKm: number;
  isOpen: boolean;
  gallery: { coverUrl: string; count: number; images?: string[] };
  /** Registration documents are projected only to the owner and authenticated admin. */
  documents?: BusinessDocument[];
  /** Set by the service projection; absent in older API payloads means full. */
  contactVisibility?: "full" | "public";
  about: string;
  serviceCount: number;
  services: Service[];
  amenities: AmenityKey[];
  mode?: BusinessMode;
  ownerId?: string;
  provinceId?: string;
  cityId?: string;
  neighborhoodId?: string;
  status?: BusinessStatus;
  /** Approval metadata is admin-only; rejectionReason is required for rejected records. */
  rejectionReason?: string;
  /** Owner/admin manage projection for an approved category-change request (D165). */
  categoryChange?: {
    id: string;
    status: "pending" | "rejected";
    requestedCategory: string;
    rejectionReason?: string;
  };
  /** Admin-list projection only (D144): founding rank when this business holds a place. */
  foundingRank?: number;
  approvedAt?: string;
  approvedBy?: string;
  createdAt?: string;
  updatedAt?: string;
  commissionRateOverride?: number;
  /** Number of calendar days including today; absent means the default of 30. */
  bookingHorizonDays?: number;
  phone?: string;
  /** Future showcase/contact fields; address remains the approved screen's field. */
  addressText?: string;
  mapPin?: string;
  lat?: number;
  lng?: number;
  /** Business-wide working windows; staff-specific rules remain on legacy records too. */
  scheduleRules?: ScheduleRule[];
  /** Business-wide breaks; each active break must fit an active working window. */
  breaks?: ScheduleBreak[];
  bookings?: ModeBooking[];
  reviews?: BusinessReview[];
  staff?: Staff[];
  serverTime?: string;
  cancellationPolicy?: CancellationPolicy;
  commissionRate?: number;
}

export type StaffPermission = "own_bookings";
export type StaffInvitationStatus = "invited" | "active" | "rejected" | "cancelled";

export interface Staff {
  id: string;
  businessId: string;
  userId?: string;
  name: string;
  /** Mobile identity used by the owner invitation workflow. */
  phone?: string;
  /** Undefined on legacy/admin-created active staff; invitations always set it. */
  status?: StaffInvitationStatus;
  /** Current invitation record, when this staff member was invited. */
  invitationId?: string;
  active: boolean;
  /** Capable services; omitted/empty legacy data means all business services. */
  serviceIds?: string[];
  /** Phase 5 staff are own-only; owners do not use the staff permission list. */
  permissions?: StaffPermission[];
  /** Defined staff hours replace business-wide hours; an empty array means closed. */
  scheduleRules?: ScheduleRule[];
  /** Staff breaks apply only when this staff schedule is defined. */
  breaks?: ScheduleBreak[];
}

export interface StaffInvitation {
  id: string;
  businessId: string;
  staffId: string;
  userId: string;
  name: string;
  phone: string;
  status: StaffInvitationStatus;
  requestId: string;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
  /** Mock SMS only; real API responses must not expose an OTP. */
  demoCode?: string;
}

export interface StaffInvitationDetails {
  businessId: string;
  businessName: string;
  name: string;
  phone: string;
  status: StaffInvitationStatus;
}


export interface BusinessModeStatus {
  businessId: string;
  mode: BusinessMode;
  hasQualifiedService: boolean;
  hasWorkingSchedule: boolean;
  futureBookings: number;
  canSwitchToBooking: boolean;
  canSwitchToShowcase: boolean;
}

export type BusinessStatus = "pending" | "approved" | "rejected" | "suspended";

/** Legacy mock values are accepted only by the persistence compatibility boundary. */
export type LegacyBusinessStatus = "active" | "inactive";
export type AppointmentStatus = BookingStatus;

export interface Appointment {
  id: string;
  customer: { id?: string; name: string; avatarUrl?: string };
  serviceName: string;
  /** ISO 8601 */
  startsAt: string;
  status: AppointmentStatus;
}

export interface DashboardData {
  /** ISO 8601; "today" is decided against this, not the device clock. */
  serverTime: string;
  hasUnreadNotifications: boolean;
  business: {
    id: string;
    name: string;
    category: string;
    status: BusinessStatus;
    rating: number;
    reviewCount: number;
    coverUrl: string;
    logoUrl?: string | null;
  };
  /** Toman */
  income: { amount: number; growthPercent: number; monthlySeries: number[] };
  today: { total: number; pending: number; completed: number; cancelled: number };
  latestAppointments: Appointment[];
}

export interface BusinessCustomer {
  id: string;
  businessId: string;
  customerId?: string;
  phone: string;
  /** Optional display snapshot; phone remains the manual-add identity. */
  name?: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface ProfileReview {
  id: string;
  businessId: string;
  businessName: string;
  businessCoverUrl: string;
  rating: number;
  text: string;
  createdAt: string;
  bookingId?: string;
  source: "booking" | "manual_customer";
  /** True when an administrator hid this review from public pages. */
  hidden?: boolean;
}

export type Role = "guest" | "customer" | "business" | "staff" | "admin";

export type ReferralOwnerKind = "user" | "business";
export type ReferralStatus = "registered" | "qualified";

/**
 * One invitee attributed to one referrer (REF-1, D137). `qualified` is set in
 * Part B when the invitee completes their first online booking (D138).
 */
export interface ReferralRecord {
  id: string;
  code: string;
  referrerKind: ReferralOwnerKind;
  referrerId: string;
  inviteeUserId: string;
  status: ReferralStatus;
  createdAt: string;
  qualifiedAt?: string;
  qualifyingBookingId?: string;
}

/** Immutable reward terms frozen onto a coupon at issuance and onto its booking at use (D138). */
export interface ReferralRewardSnapshot {
  discountPercent: number;
  maxDiscountAmount: number | null;
  limitToCommission: boolean;
  requiredInvites: number;
}

export type ReferralCouponStatus = "available" | "used";

/**
 * One reward coupon earned by a referring user (REF-2). Business-owned users
 * and business referrers never receive one. `used` coupons stay attached to
 * their booking; a full refund (or business cancellation) restores the coupon
 * to `available` for reuse.
 */
export interface ReferralCoupon {
  id: string;
  userId: string;
  status: ReferralCouponStatus;
  terms: ReferralRewardSnapshot;
  issuedAt: string;
  usedBookingId?: string;
  usedAt?: string;
  /** Actual discount in Toman applied on the current/last use. */
  discountAmount?: number;
  restoredAt?: string;
}

export interface Session {
  role: Role;
  userId: string | null;
  /** The account's own immutable referral code (REF-1); absent for guests. */
  referralCode?: string;
  /** Set only by the dedicated OTP + password admin login flow. */
  adminAuthenticated?: boolean;
  cityId: string;
  /** False/undefined means the one-time first-use city choice is still needed. */
  citySelected?: boolean;
  neighborhoodId: string | null;
  phone?: string;
  name?: string;
  avatarUrl?: string | null;
  addressText?: string;
  lat?: number | null;
  lng?: number | null;
  passwordSet?: boolean;
  businessId?: string | null;
  businessMode?: BusinessMode | null;
}

export interface Province {
  id: string;
  name: string;
  active?: boolean;
}

export interface City {
  id: string;
  name: string;
  provinceId?: string;
  lat?: number | null;
  lng?: number | null;
  active?: boolean;
}

export interface Neighborhood {
  id: string;
  name: string;
  cityId: string;
  lat?: number | null;
  lng?: number | null;
  active?: boolean;
}

export interface Campaign {
  id: string;
  title: string;
  /** Maximum number of eligible customers who can redeem. */
  limit: number;
  usedCount: number;
  active: boolean;
  createdAt: string;
}

export interface CampaignRedemption {
  id: string;
  campaignId: string;
  customerId: string;
  createdAt: string;
}

/** Admin-defined structural limits; no package-specific preset is assumed. */
export interface PackageLimits {
  maxServices?: number;
  [key: string]: number | boolean | string | undefined;
}

export interface PackageDefinition {
  id: string;
  name: string;
  /** Integer Toman, entered by the admin. */
  price: number;
  durationDays: number;
  limits: PackageLimits;
  /** Admin-defined feature keys; contents remain OQ-17. */
  featureFlags: string[];
  active: boolean;
  createdAt: string;
}

export type BusinessPackageStatus = "active" | "expired";

export interface BusinessPackage {
  id: string;
  businessId: string;
  packageId: string;
  /** Display/finance snapshots retained when the admin later edits the definition. */
  packageName?: string;
  packagePrice?: number;
  /** Optional retry key used to make repeated assignment requests idempotent. */
  saleKey?: string;
  status: BusinessPackageStatus;
  expiresAt: string;
  createdAt: string;
}

export interface Entitlements {
  businessId: string;
  features: string[];
  limits: PackageLimits;
  assignments: BusinessPackage[];
  /** D144 central founding hook: rank when the business holds a founding place. */
  foundingRank?: number;
}

/** One permanent founding place (D144): category and rank freeze at assignment. */
export interface FoundingRecord {
  businessId: string;
  category: string;
  rank: number;
  assignedAt: string;
}

/** Owner-facing founding state for the dashboard card (D144); never public. */
export interface FoundingInfo {
  rank: number;
  category: string;
  limit: number;
}

export interface FoundingCategoryStats {
  category: string;
  used: number;
  remaining: number;
}

export interface FoundingOverview {
  enabled: boolean;
  limit: number;
  categories: FoundingCategoryStats[];
}

export type AdminAccess = "none" | "view" | "edit";

/** Admin role presets; each expands to a per-section access map in the admin service. */
export type AdminRolePreset = "super_admin" | "operations" | "finance" | "content" | "viewer";

export interface AdminUser {
  id: string;
  name: string;
  phone: string;
  role: Role;
  cityId: string;
  businessId?: string | null;
  active?: boolean;
  createdAt?: string;
}

/** Developer-only fixture used by the lazy dev panel to switch test sessions. */
export interface TestUser {
  id: string;
  name: string;
  role: Role;
  cityId: string;
  phone?: string;
  businessId?: string | null;
  businessMode?: BusinessMode | null;
}
