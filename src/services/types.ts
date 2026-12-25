import type {
  BusinessDetail,
  BusinessMode,
  BusinessReview,
  Booking,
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
  ProfileReview,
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

export interface AuthService {
  requestOtp(phone: string): MaybePromise<OtpRequest>;
  verifyOtp(requestId: string, code: string): MaybePromise<AuthResult>;
  loginWithPassword(phone: string, password: string): MaybePromise<AuthResult>;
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
