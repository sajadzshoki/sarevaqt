/**
 * Mock payloads shaped like the future API responses.
 * Replace each export with a fetch when the API exists; the types stay.
 */
import businessJson from "./business.json";
import dashboardJson from "./dashboard.json";
import homeJson from "./home.json";

export type CategoryIcon = "grid" | "barbell" | "scissors" | "heart" | "car";

export interface Category {
  id: string;
  name: string;
  icon: CategoryIcon;
}

export interface BusinessSummary {
  id: string;
  name: string;
  coverUrl: string;
  rating: number;
  distanceKm: number;
  isFavorite: boolean;
}

export interface HomeData {
  city: { id: string; name: string };
  hasUnreadNotifications: boolean;
  categories: Category[];
  promotion: { id: string; discountPercent: number; subtitle: string; imageUrl: string };
  nearbyBusinesses: BusinessSummary[];
}

export type AmenityKey = "online_booking" | "card_payment" | "refreshments" | "wifi" | "parking";

export interface Service {
  id: string;
  name: string;
  durationMinutes: number;
  /** Toman */
  price: number;
  imageUrl: string;
}

export interface BusinessDetail {
  id: string;
  name: string;
  category: string;
  isVerified: boolean;
  rating: number;
  reviewCount: number;
  address: string;
  distanceKm: number;
  isOpen: boolean;
  gallery: { coverUrl: string; count: number };
  about: string;
  serviceCount: number;
  services: Service[];
  amenities: AmenityKey[];
}

export type BusinessStatus = "active" | "inactive";
export type AppointmentStatus = "in_progress" | "confirmed" | "cancelled";

export interface Appointment {
  id: string;
  customer: { name: string; avatarUrl: string };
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
  };
  /** Toman */
  income: { amount: number; growthPercent: number; monthlySeries: number[] };
  today: { total: number; pending: number; completed: number; cancelled: number };
  latestAppointments: Appointment[];
}

export const home = homeJson as HomeData;
export const business = businessJson as BusinessDetail;
export const dashboard = dashboardJson as DashboardData;
