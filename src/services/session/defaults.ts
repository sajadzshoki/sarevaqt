import type { Session } from "@/types/models";

/** A fresh guest session; callers may override profile/location fields. */
export function guestSession(patch: Partial<Session> = {}): Session {
  return {
    role: "guest",
    userId: null,
    cityId: "tehran",
    citySelected: false,
    neighborhoodId: null,
    ...patch,
  };
}

/** Include every account field when replacing a session through a PATCH API. */
export function completeSession(session: Session): Session {
  return {
    ...guestSession(),
    ...session,
    citySelected: session.citySelected ?? false,
    phone: session.phone ?? "",
    name: session.name ?? "",
    avatarUrl: session.avatarUrl ?? null,
    addressText: session.addressText ?? "",
    lat: session.lat ?? null,
    lng: session.lng ?? null,
    passwordSet: session.passwordSet ?? false,
    businessId: session.businessId ?? null,
    businessMode: session.businessMode ?? null,
  };
}
