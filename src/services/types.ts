import type {
  BusinessDetail,
  BusinessMode,
  BusinessStatus,
  BusinessReview,
  BusinessCustomer,
  Category,
  AdminUser,
  Booking,
  BookingStatus,
  CancellationPolicy,
  CategoryIcon,
  FinanceData,
  FinancePeriod,
  BookingAvailability,
  BookingSlot,
  CancellationResult,
  PaymentResult,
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
  Role,
  Session,
} from "@/types/models";

/** Mock services may answer synchronously; API services return promises. */
export type MaybePromise<T> = T | Promise<T>;

/** Typed service interfaces. Each domain has a `mock` and an `api` implementation. */
export interface HomeService {
  getHome(cityId: string): MaybePromise<HomeData>;
}

export interface DiscoveryService {
  search(filters: DiscoveryFilters): MaybePromise<DiscoveryResult>;
}

export interface BusinessService {
  /** `null` when no detail page exists for the id. */
  getBusinessDetail(id: string): MaybePromise<BusinessDetail | null>;
}

export interface BusinessUpdateInput {
  name?: string;
  category?: string;
  address?: string;
  phone?: string;
  bookingHorizonDays?: number;
  commissionRate?: number;
}

export interface ServiceInput {
  id?: string;
  name: string;
  durationMinutes?: number | null;
  price?: number | null;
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

export interface StaffInput {
  id?: string;
  name: string;
  active?: boolean;
  serviceIds: string[];
  userId?: string;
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
  getBusiness(businessId: string): MaybePromise<BusinessDetail>;
  updateBusiness(businessId: string, input: BusinessUpdateInput): MaybePromise<BusinessDetail>;
  saveService(businessId: string, input: ServiceInput): MaybePromise<BusinessDetail>;
  saveSchedule(businessId: string, input: ScheduleRuleInput): MaybePromise<BusinessDetail>;
  saveStaff(businessId: string, input: StaffInput): MaybePromise<BusinessDetail>;
  getAppointments(businessId: string, date?: string): MaybePromise<Booking[]>;
  updateBookingStatus(businessId: string, bookingId: string, status: BookingStatus): MaybePromise<Booking>;
  createManualBooking(businessId: string, input: CreateManualBookingInput): MaybePromise<Booking>;
  listCustomers(businessId: string): MaybePromise<BusinessCustomer[]>;
  addCustomer(businessId: string, input: AddBusinessCustomerInput): MaybePromise<BusinessCustomer>;
  getFinance(businessId: string, period?: FinancePeriod): MaybePromise<FinanceData>;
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

export interface AdminLoginInput {
  requestId: string;
  phone: string;
  code: string;
  password: string;
}

export interface AdminBusinessUpdate {
  name?: string;
  category?: string;
  status?: BusinessStatus;
  /** Null clears the override and makes new bookings use the platform default. */
  commissionRateOverride?: number | null;
  /** Null clears the policy override and makes new bookings use platform cancellation defaults. */
  cancellationPolicy?: CancellationPolicy | null;
}

export interface AdminUserUpdate {
  name?: string;
  role?: Role;
  cityId?: string;
  active?: boolean;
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
  active?: boolean;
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

export interface AdminService {
  getBusinesses(): MaybePromise<BusinessDetail[]>;
  updateBusiness(businessId: string, input: AdminBusinessUpdate): MaybePromise<BusinessDetail>;
  getUsers(): MaybePromise<AdminUser[]>;
  updateUser(userId: string, input: AdminUserUpdate): MaybePromise<AdminUser>;
  getLocations(): MaybePromise<AdminLocationData>;
  saveLocation(input: AdminLocationInput): MaybePromise<AdminLocationData>;
  getCategories(): MaybePromise<Category[]>;
  saveCategory(input: AdminCategoryInput): MaybePromise<Category[]>;
  getBookings(): MaybePromise<Booking[]>;
  updateBookingStatus(businessId: string, bookingId: string, status: BookingStatus): MaybePromise<Booking>;
  getFinance(period?: FinancePeriod): MaybePromise<AdminFinanceOverview>;
  getPolicy(): MaybePromise<PlatformPolicy>;
  updatePolicy(patch: Partial<PlatformPolicy>): MaybePromise<PlatformPolicy>;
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
  ): MaybePromise<AuthResult>;
  setPassword(phone: string, password: string): MaybePromise<void>;
  logout(): MaybePromise<void>;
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
