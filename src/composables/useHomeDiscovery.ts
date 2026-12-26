import { useEffect, useState } from "react";
import { bookingService, discoveryService } from "@/services";
import { readRecentlyViewedBusinessIds, recentBookingBusinessIds } from "@/lib/homeActivity";
import type { Booking, BusinessSummary, DiscoveryResult, Neighborhood } from "@/types/models";
import { useSession } from "./session";

interface HomeDiscoveryData {
  businesses: BusinessSummary[];
  recentlyViewed: BusinessSummary[];
  recentlyBooked: BusinessSummary[];
  neighborhoods: Neighborhood[];
}

/**
 * Data-backed Home discovery rows. Recent views are local IDs only; recent
 * bookings come from the customer's own booking endpoint, never another user.
 */
export function useHomeDiscovery() {
  const { session } = useSession();
  const [result, setResult] = useState<DiscoveryResult | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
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
          discoveryService.search({ cityId: session.cityId }),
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
  const byId = new Map(businesses.map((business) => [business.id, business]));
  const viewedIds = readRecentlyViewedBusinessIds(session.userId);
  const recentlyViewed = viewedIds.map((id) => byId.get(id)).filter((item): item is BusinessSummary => Boolean(item));
  const recentlyBooked = recentBookingBusinessIds(bookings)
    .map((id) => byId.get(id))
    .filter((item): item is BusinessSummary => Boolean(item));
  const data: HomeDiscoveryData = {
    businesses,
    recentlyViewed,
    recentlyBooked,
    neighborhoods: result?.neighborhoods ?? [],
  };

  return { ...data, loading, error, reload: () => setRevision((value) => value + 1) };
}
