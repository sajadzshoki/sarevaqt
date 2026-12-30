import { useEffect, useState } from "react";
import { bookingService, businessService, discoveryService } from "@/services";
import { isBookableService, tehranDayKey } from "@/lib/booking";
import {
  nextActiveBooking,
  readRecentlyViewedBusinessIds,
  recentBookingBusinessIds,
  rebookBusinessIds,
} from "@/lib/homeActivity";
import type { Booking, BusinessSummary, DiscoveryResult, Neighborhood } from "@/types/models";
import { HOME_DISCOVERY_LIMIT } from "@/lib/discoveryLimits";
import { useSession } from "./session";

export interface TodayFreeSlot {
  business: BusinessSummary;
  startsAt: string;
  serviceId: string;
}

interface HomeDiscoveryData {
  businesses: BusinessSummary[];
  recentlyViewed: BusinessSummary[];
  recentlyBooked: BusinessSummary[];
  rebookBusinesses: BusinessSummary[];
  bookings: Booking[];
  viewedIds: string[];
  nextBooking: Booking | null;
  todayFree: TodayFreeSlot[];
  neighborhoods: Neighborhood[];
}

const TODAY_FREE_CANDIDATES = 12;

/**
 * Data-backed Home discovery rows. Recent views are local IDs only; recent
 * bookings come from the customer's own booking endpoint, never another user.
 * "Free today" slots come from the booking availability engine per business.
 */
export function useHomeDiscovery() {
  const { session } = useSession();
  const [result, setResult] = useState<DiscoveryResult | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [todayFree, setTodayFree] = useState<TodayFreeSlot[]>([]);
  const [serverNow, setServerNow] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError(false);
        }
        const ownBookings = session.role === "customer" && session.userId
          ? bookingService.listMine()
          : [];
        return Promise.all([
          discoveryService.search({ cityId: session.cityId, limit: HOME_DISCOVERY_LIMIT }),
          ownBookings,
        ]);
      })
      .then(([discovery, ownBookings]) => {
        if (!active) return;
        setResult(discovery);
        setBookings(ownBookings);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [revision, session.cityId, session.role, session.userId]);

  const businesses = result?.businesses ?? [];
  const businessesKey = businesses.map((business) => business.id).join(",");
  useEffect(() => {
    if (!businessesKey || error) return undefined;
    let active = true;
    const candidates = businesses
      .filter((business) => (business.mode ?? "booking") !== "showcase" && business.hasDetail !== false)
      .slice(0, TODAY_FREE_CANDIDATES);
    void Promise.allSettled(candidates.map(async (business) => {
      const detail = await businessService.getBusinessDetail(business.id);
      const service = detail?.services.find(isBookableService);
      if (!detail || !service) return null;
      const availability = await bookingService.getAvailability({
        businessId: business.id,
        serviceIds: [service.id],
      });
      // Only today's first available day counts, judged by the engine's server time.
      if (availability.serverTime) setServerNow(availability.serverTime);
      if (availability.serverTime) setServerNow(availability.serverTime);
      if (!availability.date || availability.date !== tehranDayKey(availability.serverTime)) return null;
      const first = [...availability.slots].sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
      return first ? { business, startsAt: first.startsAt, serviceId: service.id } satisfies TodayFreeSlot : null;
    })).then((settled) => {
      if (!active) return;
      setTodayFree(settled.flatMap((entry) => entry.status === "fulfilled" && entry.value ? [entry.value] : []));
    });
    return () => { active = false; };
    // businessesKey identifies the candidate set; the list itself is read once per key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessesKey, error]);

  const byId = new Map(businesses.map((business) => [business.id, business]));
  const viewedIds = readRecentlyViewedBusinessIds(session.userId);
  const recentlyViewed = viewedIds.map((id) => byId.get(id)).filter((item): item is BusinessSummary => Boolean(item));
  const recentlyBooked = recentBookingBusinessIds(bookings)
    .map((id) => byId.get(id))
    .filter((item): item is BusinessSummary => Boolean(item));
  const rebookBusinesses = rebookBusinessIds(bookings)
    .map((id) => byId.get(id))
    .filter((item): item is BusinessSummary => Boolean(item));
  const data: HomeDiscoveryData = {
    businesses,
    recentlyViewed,
    recentlyBooked,
    rebookBusinesses,
    bookings,
    viewedIds,
    nextBooking: nextActiveBooking(bookings, serverNow ? new Date(serverNow) : new Date()),
    todayFree,
    neighborhoods: result?.neighborhoods ?? [],
  };

  return { ...data, loading, error, reload: () => setRevision((value) => value + 1) };
}
