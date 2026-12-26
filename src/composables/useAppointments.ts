import { useEffect, useState } from "react";
import { bookingService, reviewService } from "@/services";
import type { Booking, ProfileReview } from "@/types/models";
import { useSession } from "./session";

interface AppointmentData {
  bookings: Booking[];
  reviews: ProfileReview[];
}

/** The signed-in customer's own appointments and reviews, never another account's data. */
export function useAppointments() {
  const { session } = useSession();
  const [data, setData] = useState<AppointmentData>({ bookings: [], reviews: [] });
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
        return Promise.all([bookingService.listMine(), reviewService.listMine()]);
      })
      .then(([bookings, reviews]) => {
        if (active) setData({ bookings, reviews });
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [revision, session.userId]);

  return {
    ...data,
    loading,
    error,
    reload: () => setRevision((value) => value + 1),
  };
}
