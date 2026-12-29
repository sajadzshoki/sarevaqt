import { projectBusinessPrivacy } from "@/lib/businessPrivacy";
import type { Booking, BusinessDetail, Session } from "@/types/models";
import type { BusinessService } from "../types";
import { apiBookingService } from "../booking/api";
import { apiSessionService } from "../session/api";
import { guestSession } from "../session/defaults";
import { apiRequest } from "../http";

export const apiBusinessService: BusinessService = {
  async getBusinessDetail(id: string): Promise<BusinessDetail | null> {
    const detail = await apiRequest<BusinessDetail | null>(`/businesses/${encodeURIComponent(id)}`, { nullOn404: true });
    if (!detail) return null;
    // Showcase has always had public contact details and needs no extra reads.
    if ((detail.mode ?? "booking") === "showcase") {
      return { ...detail, contactVisibility: "full" };
    }

    // Fail closed if the session or booking lookup is unavailable. The API
    // server must apply the same projection; this client projection also keeps
    // older/server-unscoped payloads from leaking contact fields to the UI.
    let session: Session;
    try {
      session = await apiSessionService.get();
    } catch {
      session = guestSession();
    }
    let bookings: Booking[] = [];
    if (session.role === "customer" && session.userId) {
      try {
        bookings = await apiBookingService.listMine();
      } catch {
        bookings = [];
      }
    }
    return projectBusinessPrivacy(detail, session, bookings);
  },
};
