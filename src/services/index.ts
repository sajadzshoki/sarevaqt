/**
 * The active implementation of every domain service. The modes step swaps this
 * barrel between `impl/mock.ts` and `impl/api.ts` with a Vite alias driven by
 * runtime config — callers only ever import from `@/services`.
 */
export * from "@/services/impl";
export type {
  AuthResult,
  AuthService,
  AdminLoginInput,
  AdminService,
  AdminBusinessUpdate,
  AdminUserUpdate,
  AdminLocationData,
  AdminLocationInput,
  AdminCategoryInput,
  AdminFinanceRow,
  AdminFinanceOverview,
  BookingService,
  AvailabilityRequest,
  CreateBookingInput,
  SlotRequest,
  BusinessModeService,
  BusinessService,
  BusinessManagementService,
  CreateManualBookingInput,
  AddBusinessCustomerInput,
  BusinessUpdateInput,
  ServiceInput,
  ScheduleRuleInput,
  StaffInput,
  DashboardService,
  DiscoveryService,
  FavoritesService,
  HomeService,
  LocationService,
  OtpRequest,
  ReviewService,
  SessionService,
} from "./types";
