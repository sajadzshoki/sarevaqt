import type {
  BusinessDetail,
  BusinessMode,
  BusinessStatus,
  BusinessReview,
  BusinessCustomer,
  Category,
  ContentPage,
  ContentSlug,
  SupportContent,
  AppVersion,
  ReleaseRuntime,
  StorePlatform,
  FeedbackCategory,
  FeedbackItem,
  FeedbackStatus,
  AdminUser,
  Booking,
  BookingStatus,
  CancellationPolicy,
  CategoryIcon,
  FinanceData,
  FinancePeriod,
  AdminSettlementOverview,
  AdminActivityEntry,
  FoundingInfo,
  FoundingOverview,
  PayoutMethod,
  SettlementData,
  SettlementRequest,
  BookingAvailability,
  BookingSlot,
  CancellationResult,
  PaymentResult,
  Campaign,
  PackageDefinition,
  PackageLimits,
  BusinessPackage,
  Entitlements,
  BusinessModeStatus,
  City,
  DashboardData,
  DiscoveryFilters,
  DiscoveryResult,
  HomeData,
  Neighborhood,
  OnboardingRole,
  PlatformPolicy,
  ProfileReview,
  Province,
  ReferralCouponStatus,
  ReferralOwnerKind,
  ReferralRecord,
  ReferralStatus,
  Role,
  Session,
  StaffInvitation,
  StaffInvitationDetails,
} from "@/types/models";

import type { NotificationItem } from "@/lib/notifications";
import type { AdminRolePreset } from "@/types/models";

/** Mock services may answer synchronously; API services return promises. */
export type MaybePromise<T> = T | Promise<T>;

/** Typed service interfaces. Each domain has a `mock` and an `api` implementation. */
export interface HomeOrigin {
  lat: number;
  lng: number;
}

export interface HomeService {
  /** The optional user origin is used for distance sorting before public projection. */
  getHome(cityId: string, origin?: HomeOrigin | null): MaybePromise<HomeData>;
}

export interface ContentService {
  getPage(slug: ContentSlug): MaybePromise<ContentPage | null>;
  getSupport(): MaybePromise<SupportContent>;
}

export interface ReleaseService {
  getRuntime(): MaybePromise<ReleaseRuntime>;
  getUpdate(runtime: ReleaseRuntime): MaybePromise<AppVersion | null>;
  listRecentReleaseNotes(platform?: StorePlatform): MaybePromise<AppVersion[]>;
  dismissOptional(versionId: string): MaybePromise<void>;
}

export interface CreateFeedbackInput {
  categoryId: string;
  description: string;
}

export interface FeedbackService {
  listCategories(): MaybePromise<FeedbackCategory[]>;
  create(input: CreateFeedbackInput): MaybePromise<FeedbackItem>;
}

export interface DiscoveryService {
  search(filters: DiscoveryFilters): MaybePromise<DiscoveryResult>;
}

export interface BusinessService {
  /** `null` when no detail page exists for the id. */
  getBusinessDetail(id: string): MaybePromise<BusinessDetail | null>;
}

export interface CreateBusinessInput {
  name: string;
  category: string;
  address: string;
  phone: string;
  provinceId: string;
  cityId: string;
  neighborhoodId?: string;
  mapPin: string;
  addressText?: string;
  about?: string;
  lat: number;
  lng: number;
  mode?: BusinessMode;
  logoUrl?: string | null;
  gallery?: { coverUrl: string; images?: string[] };
  documents?: Array<{ id?: string; kind: "license" | "other"; name: string; dataUrl: string }>;
}

export interface BusinessUpdateInput {
  name?: string;
  category?: string;
  address?: string;
  phone?: string;
  provinceId?: string;
  cityId?: string;
  neighborhoodId?: string;
  mapPin?: string;
  addressText?: string;
  lat?: number | null;
  lng?: number | null;
  about?: string;
  bookingHorizonDays?: number;
  commissionRate?: number;
  /** Null clears the current logo; omission leaves it unchanged. */
  logoUrl?: string | null;
  gallery?: { coverUrl: string; images?: string[] };
  documents?: Array<{ id?: string; kind: "license" | "other"; name: string; dataUrl: string }>;
  /** Owner resubmission is explicit; ordinary approved edits do not change approval. */
  resubmit?: boolean;
  /** Complete business-wide break collection; omitted leaves existing breaks unchanged. */
  breaks?: ScheduleBreakInput[];
}

export interface ServiceInput {
  id?: string;
  name: string;
  durationMinutes?: number | null;
  price?: number | null;
  imageUrl?: string;
  paymentMode?: "none" | "deposit";
  depositKind?: "percent" | "fixed";
  depositValue?: number;
  active?: boolean;
}

export interface ScheduleRuleInput {
  id?: string;
  weekday: number;
  startMinute: number;
  endMinute: number;
  active?: boolean;
  staffId?: string;
}

export interface ScheduleBreakInput {
  id?: string;
  weekday: number;
  startMinute: number;
  endMinute: number;
  active?: boolean;
}

export interface StaffInput {
  id?: string;
  name: string;
  active?: boolean;
  serviceIds: string[];
  userId?: string;
  /** Defined staff hours replace business hours when supplied. */
  scheduleRules?: ScheduleRuleInput[];
  /** Breaks for the defined staff schedule; omitted preserves existing staff breaks. */
  breaks?: ScheduleBreakInput[];
}

/** Complete schedule/break draft for one business-wide or staff scope. */
export interface ScheduleDraftInput {
  /** Omitted means business-wide hours; staff id selects an individual schedule. */
  staffId?: string;
  rules: ScheduleRuleInput[];
  breaks: ScheduleBreakInput[];
}

export interface InviteStaffInput {
  businessId: string;
  name: string;
  phone: string;
  serviceIds: string[];
}

export interface StaffInvitationResult {
  business: BusinessDetail;
  invitation: StaffInvitation;
}

export interface StaffInvitationResponseInput {
  requestId: string;
  code: string;
  decision: "accept" | "reject";
}


export interface CreateManualBookingInput {
  customerName: string;
  /** Optional for a walk-in; when supplied it must be a valid Iranian mobile number. */
  customerPhone?: string;
  serviceIds: string[];
  startsAt: string;
  staffId?: string;
}

export interface AddBusinessCustomerInput {
  phone: string;
  name?: string;
}

export interface BusinessManagementService {
  createBusiness(input: CreateBusinessInput): MaybePromise<BusinessDetail>;
  getBusiness(businessId: string): MaybePromise<BusinessDetail>;
  updateBusiness(businessId: string, input: BusinessUpdateInput): MaybePromise<BusinessDetail>;
  saveService(businessId: string, input: ServiceInput): MaybePromise<BusinessDetail>;
  saveSchedule(businessId: string, input: ScheduleRuleInput): MaybePromise<BusinessDetail>;
  saveScheduleDraft(businessId: string, input: ScheduleDraftInput): MaybePromise<BusinessDetail>;
  saveStaff(businessId: string, input: StaffInput): MaybePromise<BusinessDetail>;
  getAppointments(businessId: string, date?: string): MaybePromise<Booking[]>;
  updateBookingStatus(businessId: string, bookingId: string, status: BookingStatus): MaybePromise<Booking>;
  createManualBooking(businessId: string, input: CreateManualBookingInput): MaybePromise<Booking>;
  listCustomers(businessId: string): MaybePromise<BusinessCustomer[]>;
  addCustomer(businessId: string, input: AddBusinessCustomerInput): MaybePromise<BusinessCustomer>;
  getFinance(businessId: string, period?: FinancePeriod): MaybePromise<FinanceData>;
  /** Owner/admin read-only settlement status and history; staff are forbidden. */
  getSettlements(businessId: string): MaybePromise<SettlementData>;
  /** D143: owner submits a payout request (card or IBAN) for the eligible total. */
  requestSettlement(businessId: string, input: SettlementRequestInput): MaybePromise<SettlementRequest>;
  /** D144: the owner's founding state (rank/limit) or null when not a founder. */
  getFoundingInfo(businessId: string): MaybePromise<FoundingInfo | null>;
}

export interface StaffInvitationService {
  invite(input: InviteStaffInput): MaybePromise<StaffInvitationResult>;
  resend(businessId: string, staffId: string): MaybePromise<StaffInvitationResult>;
  cancel(businessId: string, staffId: string): MaybePromise<BusinessDetail>;
  /** Public, minimal invitation details; never returns the OTP or staff directory. */
  get(requestId: string): MaybePromise<StaffInvitationDetails>;
  respond(input: StaffInvitationResponseInput): MaybePromise<AuthResult>;
}


export interface SlotRequest {
  businessId: string;
  /** Legacy single-service slot endpoint. */
  serviceId: string;
  date: string;
  staffId?: string;
}

export interface AvailabilityRequest {
  businessId: string;
  serviceIds: string[];
  /** Tehran calendar day (YYYY-MM-DD); omitted selects the first available day. */
  date?: string;
  staffId?: string;
}

export interface CreateBookingInput {
  businessId: string;
  /** Ordered consecutive services. */
  serviceIds: string[];
  /** Legacy optional single-service field; new clients use `serviceIds`. */
  serviceId?: string;
  startsAt: string;
  staffId?: string;
  /** REF-2: attach one available referral coupon to this deposit booking. */
  referralCouponId?: string;
}

export interface BookingService {
  getSlots(request: SlotRequest): MaybePromise<BookingSlot[]>;
  getAvailability(request: AvailabilityRequest): MaybePromise<BookingAvailability>;
  create(input: CreateBookingInput): MaybePromise<Booking>;
  pay(bookingId: string): MaybePromise<PaymentResult>;
  listMine(): MaybePromise<Booking[]>;
  cancel(bookingId: string, by: "customer" | "business" | "staff"): MaybePromise<CancellationResult>;
}

export interface DashboardService {
  getDashboard(): MaybePromise<DashboardData>;
}

export interface FavoritesService {
  list(): MaybePromise<string[]>;
  toggle(businessId: string): MaybePromise<string[]>;
}

export interface SessionService {
  get(): MaybePromise<Session>;
  update(patch: Partial<Session>): MaybePromise<Session>;
  /** Replace all account fields after login, so a previous account cannot leak through. */
  replace(session: Session): MaybePromise<Session>;
}

export interface LocationService {
  listProvinces(): MaybePromise<Province[]>;
  listCities(): MaybePromise<City[]>;
  listNeighborhoods(cityId: string): MaybePromise<Neighborhood[]>;
}

export interface OtpRequest {
  requestId: string;
  expiresIn: number;
  /** Mock only; the real API does not return a code. */
  demoCode?: string;
}

export interface AuthResult {
  session: Session;
  isNewUser: boolean;
}

export interface PasswordChangeInput {
  phone: string;
  requestId: string;
  code: string;
  password: string;
  /** Required only when the account already has a password. */
  currentPassword?: string;
}


export interface AdminLoginInput {
  requestId: string;
  phone: string;
  code: string;
  password: string;
}

export interface AdminBusinessCreateInput {
  name: string;
  category: string;
  ownerId: string;
  address: string;
  phone?: string;
  provinceId?: string;
  cityId?: string;
  neighborhoodId?: string;
  mapPin?: string;
  addressText?: string;
  lat?: number | null;
  lng?: number | null;
  about?: string;
  mode?: BusinessMode;
  logoUrl?: string | null;
  gallery?: { coverUrl: string; images?: string[] };
}

export interface AdminBusinessUpdate {
  name?: string;
  category?: string;
  address?: string;
  phone?: string;
  provinceId?: string;
  cityId?: string;
  neighborhoodId?: string;
  mapPin?: string;
  addressText?: string;
  lat?: number | null;
  lng?: number | null;
  about?: string;
  bookingHorizonDays?: number;
  status?: BusinessStatus;
  rejectionReason?: string;
  /** Null clears the current logo; omission leaves it unchanged. */
  logoUrl?: string | null;
  gallery?: { coverUrl: string; images?: string[] };
  /** Null clears the override and makes new bookings use the platform default. */
  commissionRateOverride?: number | null;
  /** Null clears the policy override and makes new bookings use platform cancellation defaults. */
  cancellationPolicy?: CancellationPolicy | null;
}

export interface AdminUserUpdate {
  name?: string;
  phone?: string;
  role?: Role;
  cityId?: string;
  businessId?: string | null;
  active?: boolean;
}

export interface AdminBookingUpdate {
  startsAt?: string;
  customerName?: string;
  customerPhone?: string | null;
  staffId?: string | null;
  status?: BookingStatus;
}

export interface AdminLocationData {
  provinces: Province[];
  cities: City[];
  neighborhoods: Neighborhood[];
}

export interface AdminLocationInput {
  kind: "province" | "city" | "neighborhood";
  id?: string;
  name: string;
  provinceId?: string;
  cityId?: string;
  active?: boolean;
}

export interface AdminCategoryInput {
  id?: string;
  name: string;
  icon: CategoryIcon;
  imageUrl?: string;
  active?: boolean;
  sortOrder?: number;
  showOnHome?: boolean;
}

export interface AdminContentPageInput {
  id: string;
  title: string;
  markdown: string;
}

export interface AdminAppVersionInput {
  id?: string;
  versionCode: number;
  versionName: string;
  releaseNotesMarkdown: string;
  platform: StorePlatform;
  storeUrl: string;
  mandatory: boolean;
  published: boolean;
}

export interface AdminFeedbackCategoryInput {
  id: string;
  name: string;
  active: boolean;
}

export interface AdminFeedbackUpdate {
  status?: FeedbackStatus;
  internalNote?: string;
}

export interface AdminFinanceRow {
  businessId: string;
  businessName: string;
  finance: FinanceData;
}

export interface AdminFinanceOverview {
  total: FinanceData;
  rows: AdminFinanceRow[];
}

export interface SettlementRequestInput {
  method: PayoutMethod;
  /** Card digits or IBAN; normalized and validated by the service. */
  destination: string;
}

export interface RecordSettlementInput {
  businessId: string;
  /** Selected complete booking groups; every eligible row in each group is required. */
  bookingIds: string[];
  settlementDate: string;
  bankReference: string;
  note?: string;
}

export interface ReverseSettlementInput {
  settlementId: string;
  reason: string;
}

export interface AdminUserCreateInput {
  name: string;
  phone: string;
  role: Role;
  cityId: string;
  businessId?: string | null;
}

/** One review row for the admin moderation list, with its moderation state applied. */
export interface AdminReview {
  id: string;
  businessId: string;
  businessName: string;
  customerId?: string;
  customerName: string;
  rating: number;
  text: string;
  source: "booking" | "manual_customer";
  bookingId?: string;
  createdAt: string;
  hidden: boolean;
  hiddenReason?: string;
}

/** Admin account projection for the Admins & roles page. */
export interface AdminAccount {
  id: string;
  name: string;
  phone: string;
  /** Stored role preset; undefined means the legacy full-access admin. */
  adminRole?: AdminRolePreset;
  active: boolean;
  permissions: Record<string, "none" | "view" | "edit">;
  createdAt?: string;
}

export interface AdminAccountInput {
  id?: string;
  name: string;
  phone: string;
  password?: string;
  active: boolean;
  permissions: Record<string, "none" | "view" | "edit">;
  adminRole?: AdminRolePreset;
}

/** Editable Home promo banner record; the customer Home reads the same record. */
export interface HomeBanner {
  discountPercent: number;
  subtitle: string;
  imageUrl: string;
  active: boolean;
}

export interface AnnouncementInput {
  title: string;
  body: string;
  /** One recipient; omitted sends to every active customer. */
  userId?: string;
}

export interface AdminService {
  getBusinesses(): MaybePromise<BusinessDetail[]>;
  createBusiness(input: AdminBusinessCreateInput): MaybePromise<BusinessDetail>;
  updateBusiness(businessId: string, input: AdminBusinessUpdate): MaybePromise<BusinessDetail>;
  getActivity(): MaybePromise<AdminActivityEntry[]>;
  getUsers(): MaybePromise<AdminUser[]>;
  createUser(input: AdminUserCreateInput): MaybePromise<AdminUser>;
  updateUser(userId: string, input: AdminUserUpdate): MaybePromise<AdminUser>;
  getUserFavorites(userId: string): MaybePromise<string[]>;
  getReviews(): MaybePromise<AdminReview[]>;
  setReviewHidden(reviewId: string, hidden: boolean, reason?: string): MaybePromise<AdminReview[]>;
  getNotifications(): MaybePromise<NotificationItem[]>;
  sendAnnouncement(input: AnnouncementInput): MaybePromise<NotificationItem[]>;
  approveCategoryChange(requestId: string): MaybePromise<BusinessDetail>;
  rejectCategoryChange(requestId: string, reason: string): MaybePromise<BusinessDetail>;
  getHomeBanner(): MaybePromise<HomeBanner>;
  saveHomeBanner(input: HomeBanner): MaybePromise<HomeBanner>;
  getAdmins(): MaybePromise<AdminAccount[]>;
  saveAdmin(input: AdminAccountInput): MaybePromise<AdminAccount[]>;
  getLocations(): MaybePromise<AdminLocationData>;
  saveLocation(input: AdminLocationInput): MaybePromise<AdminLocationData>;
  getCategories(): MaybePromise<Category[]>;
  saveCategory(input: AdminCategoryInput): MaybePromise<Category[]>;
  getContentPages(): MaybePromise<ContentPage[]>;
  saveContentPage(input: AdminContentPageInput): MaybePromise<ContentPage[]>;
  getSupport(): MaybePromise<SupportContent>;
  saveSupport(input: SupportContent): MaybePromise<SupportContent>;
  getAppVersions(): MaybePromise<AppVersion[]>;
  saveAppVersion(input: AdminAppVersionInput): MaybePromise<AppVersion[]>;
  getFeedbackCategories(): MaybePromise<FeedbackCategory[]>;
  saveFeedbackCategory(input: AdminFeedbackCategoryInput): MaybePromise<FeedbackCategory[]>;
  getFeedback(): MaybePromise<FeedbackItem[]>;
  updateFeedback(feedbackId: string, input: AdminFeedbackUpdate): MaybePromise<FeedbackItem>;
  getBookings(): MaybePromise<Booking[]>;
  updateBooking(businessId: string, bookingId: string, input: AdminBookingUpdate): MaybePromise<Booking>;
  updateBookingStatus(businessId: string, bookingId: string, status: BookingStatus): MaybePromise<Booking>;
  getFinance(period?: FinancePeriod): MaybePromise<AdminFinanceOverview>;
  getSettlements(): MaybePromise<AdminSettlementOverview>;
  recordSettlement(input: RecordSettlementInput): MaybePromise<AdminSettlementOverview>;
  reverseSettlement(input: ReverseSettlementInput): MaybePromise<AdminSettlementOverview>;
  /** D144: founding usage per category for the settings screen. */
  getFoundingStats(): MaybePromise<FoundingOverview>;
  getPolicy(): MaybePromise<PlatformPolicy>;
  updatePolicy(patch: Partial<PlatformPolicy>): MaybePromise<PlatformPolicy>;
}

export interface CampaignInput {
  id?: string;
  title: string;
  limit: number;
  active?: boolean;
}

export interface CampaignOffer extends Campaign {
  /** Whether this customer is in the campaign's first-N eligible cohort. */
  eligible: boolean;
  /** Whether this customer has already redeemed. */
  redeemed: boolean;
  remaining: number;
  canRedeem: boolean;
}

export interface CampaignService {
  /** Admin-only campaign management list. */
  list(): MaybePromise<Campaign[]>;
  /** Active offers for the signed-in customer, including eligibility state. */
  listAvailable(): MaybePromise<CampaignOffer[]>;
  save(input: CampaignInput): MaybePromise<Campaign[]>;
  /** Customer self-redemption; admin may record for a specific eligible customer. */
  redeem(campaignId: string, customerId?: string): MaybePromise<Campaign>;
}

export interface PackageInput {
  id?: string;
  name: string;
  price: number;
  durationDays: number;
  limits: PackageLimits;
  featureFlags: string[];
  active?: boolean;
}

export interface AssignPackageInput {
  businessId: string;
  packageId: string;
  /** Optional client retry key; the server must also make assignment/sale idempotent. */
  idempotencyKey?: string;
}

export interface PackageService {
  list(): MaybePromise<PackageDefinition[]>;
  save(input: PackageInput): MaybePromise<PackageDefinition[]>;
  listAssignments(): MaybePromise<BusinessPackage[]>;
  /** Member/admin assignment history, including expired assignments for status display. */
  getAssignments(businessId: string): MaybePromise<BusinessPackage[]>;
  /** Admin-confirmed sale/assignment; the mock records a settled package_sale ledger entry. */
  assign(input: AssignPackageInput): MaybePromise<BusinessPackage>;
  getEntitlements(businessId: string): MaybePromise<Entitlements>;
}

export interface AuthService {
  requestOtp(phone: string): MaybePromise<OtpRequest>;
  verifyOtp(requestId: string, code: string): MaybePromise<AuthResult>;
  loginWithPassword(phone: string, password: string): MaybePromise<AuthResult>;
  loginAdmin(input: AdminLoginInput): MaybePromise<AuthResult>;
  completeOnboarding(
    phone: string,
    role: OnboardingRole,
    businessMode?: BusinessMode,
    /** Optional referral code from the login flow (?ref=); applied best-effort, never blocks onboarding (D137). */
    referralCode?: string,
  ): MaybePromise<AuthResult>;
  requestPasswordOtp(phone: string): MaybePromise<OtpRequest>;
  setPassword(input: PasswordChangeInput): MaybePromise<void>;
  logout(): MaybePromise<void>;
}

export interface ReferralPreview {
  valid: boolean;
  referrerKind?: ReferralOwnerKind;
  referrerName?: string;
}

export type ReferralApplyFailure = "invalid_code" | "self_referral" | "already_referred" | "too_late";

export interface ReferralApplyResult {
  ok: boolean;
  reason?: ReferralApplyFailure;
}

export interface ReferralInvitee {
  userId: string;
  /** Display name only; phone numbers are never exposed here (D137). */
  name: string;
  status: ReferralStatus;
  createdAt: string;
  qualifiedAt?: string;
}

export interface MyReferralCoupon {
  id: string;
  status: ReferralCouponStatus;
  /** Frozen discount terms from issuance (percent of deposit, optional Toman cap). */
  discountPercent: number;
  maxDiscountAmount: number | null;
  limitToCommission: boolean;
  issuedAt: string;
  /** Actual Toman discount when this coupon is attached to a booking. */
  discountAmount?: number;
  usedBookingId?: string;
  /** Set when a full-refund cancellation restored this coupon to available. */
  restoredAt?: string;
}

export interface MyReferralInvite {
  /** My own immutable code; empty only for guests without an account. */
  code: string;
  invited: ReferralInvitee[];
  /** Who referred me (the record where I am the invitee), when a code was entered. */
  referrer: { kind: ReferralOwnerKind; name: string; code: string } | null;
  /** True while the signed-in user may still enter a code: never entered one and has no bookings yet. */
  canEnterCode: boolean;
  referralCount: number;
  qualifiedCount: number;
  /** REF-2 progress: qualified invites toward the next coupon and my coupons. */
  rewardsEnabled: boolean;
  requiredInvites: number;
  /** Coupon cap per user; the invite progress completes once this many coupons exist. */
  maxCouponsPerUser: number;
  /** False for business-owning users, who never earn referral coupons (D138). */
  rewardsEligible: boolean;
  coupons: MyReferralCoupon[];
  /** First available coupon for the checkout shortcut, if any. */
  availableCoupon: MyReferralCoupon | null;
}

export interface AdminReferralCoupon {
  id: string;
  userId: string;
  userName: string;
  status: ReferralCouponStatus;
  discountPercent: number;
  maxDiscountAmount: number | null;
  limitToCommission: boolean;
  issuedAt: string;
  usedBookingId?: string;
  discountAmount?: number;
  restoredAt?: string;
}

export interface AdminReferralCoupons {
  coupons: AdminReferralCoupon[];
  /** Positive total platform subsidy cost derived from append-only ledger entries. */
  subsidyTotal: number;
}

export interface BusinessReferralInfo {
  code: string;
  referralCount: number;
  qualifiedCount: number;
}

export interface AdminReferralRecord extends ReferralRecord {
  referrerName: string;
  inviteeName: string;
}

export interface AdminReferralFilters {
  status?: ReferralStatus | "all";
  referrerKind?: ReferralOwnerKind | "all";
  query?: string;
}

export interface AdminReferralCount {
  kind: ReferralOwnerKind;
  id: string;
  name: string;
  code: string;
  total: number;
  qualified: number;
}

export interface ReferralService {
  /** Format + existence check for inline hints; never throws for a bad code and never blocks login. */
  previewCode(code: string): MaybePromise<ReferralPreview>;
  /** Enter a code for the signed-in user (once, before their first booking, never their own). */
  applyCode(code: string): MaybePromise<ReferralApplyResult>;
  getMine(): MaybePromise<MyReferralInvite>;
  /** Owner/admin projection for the business panel: the business code and how many customers it brought. */
  getForBusiness(businessId: string): MaybePromise<BusinessReferralInfo>;
  listAdmin(filters?: AdminReferralFilters): MaybePromise<AdminReferralRecord[]>;
  /** Per-referrer totals for the admin counts table (users and businesses). */
  listAdminCounts(): MaybePromise<AdminReferralCount[]>;
  /** Admin coupon ledger projection (REF-2): every issued coupon plus the total subsidy cost. */
  getAdminCoupons(): MaybePromise<AdminReferralCoupons>;
}

export interface CreateReviewInput {
  businessId: string;
  bookingId?: string;
  rating: number;
  text: string;
  source?: "booking" | "manual_customer";
}

export interface ReviewService {
  listMine(): MaybePromise<ProfileReview[]>;
  listForBusiness(businessId: string): MaybePromise<BusinessReview[]>;
  create(input: CreateReviewInput): MaybePromise<BusinessReview>;
}

export interface BusinessModeService {
  getStatus(businessId: string): MaybePromise<BusinessModeStatus>;
  updateMode(businessId: string, mode: BusinessMode): MaybePromise<BusinessModeStatus>;
}
