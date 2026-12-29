import type { User } from "@prisma/client";

export interface SessionView {
  role: "guest" | "customer" | "business" | "staff" | "admin";
  userId: string | null;
  referralCode?: string;
  adminAuthenticated?: boolean;
  cityId: string;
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
  businessMode?: "booking" | "showcase" | null;
}

export function guestSession(phone?: string): SessionView {
  return {
    role: "guest",
    userId: null,
    cityId: "tehran",
    citySelected: false,
    neighborhoodId: null,
    ...(phone ? { phone } : {}),
  };
}

export function sessionFromUser(user: User, adminAuthenticated = false): SessionView {
  return {
    role: user.role,
    userId: user.id,
    referralCode: user.referralCode,
    adminAuthenticated: user.role === "admin" ? adminAuthenticated : undefined,
    cityId: user.cityId,
    citySelected: user.citySelected,
    neighborhoodId: user.neighborhoodId,
    phone: user.phone,
    name: user.name,
    avatarUrl: user.avatarUrl,
    addressText: user.addressText,
    lat: user.lat,
    lng: user.lng,
    passwordSet: Boolean(user.passwordHash),
    businessId: user.businessId,
    businessMode: user.businessMode === "showcase" || user.businessMode === "booking"
      ? user.businessMode
      : null,
  };
}
