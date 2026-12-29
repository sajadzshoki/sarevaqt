import type { Session } from "@/types/models";
import type { SessionService } from "../types";
import { ApiError, apiRequest } from "../http";
import { guestSession } from "./defaults";

type ApiUser = Omit<Session, "userId"> & { id: string };
type SessionPayload = Session | ApiUser;

const PROFILE_KEYS = [
  "name",
  "cityId",
  "citySelected",
  "neighborhoodId",
  "avatarUrl",
  "addressText",
  "lat",
  "lng",
] as const;

/** The API returns User from GET /me; auth responses may already contain Session. */
function toSession(payload: SessionPayload): Session {
  if ("userId" in payload) return payload;
  const { id, ...user } = payload;
  return { ...user, userId: id };
}

function profilePatch(patch: Partial<Session>): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  for (const key of PROFILE_KEYS) {
    if (key in patch) body[key] = patch[key];
  }
  return body;
}

async function request(init?: { method?: string; body?: unknown }): Promise<Session> {
  return toSession(await apiRequest<SessionPayload>("/me", init));
}

export const apiSessionService: SessionService = {
  async get(): Promise<Session> {
    try {
      return await request();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return guestSession();
      throw error;
    }
  },

  async update(patch: Partial<Session>): Promise<Session> {
    try {
      return await request({ method: "PATCH", body: profilePatch(patch) });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return guestSession();
      throw error;
    }
  },

  async replace(session: Session): Promise<Session> {
    if (!session.userId) return this.get();
    try {
      return await request({ method: "PATCH", body: profilePatch(session) });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return guestSession();
      throw error;
    }
  },
};
