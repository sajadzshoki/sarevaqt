import type { Session } from "@/types/models";
import type { SessionService } from "../types";
import { apiRequest } from "../http";

type ApiUser = Omit<Session, "userId"> & { id: string };
type SessionPayload = Session | ApiUser;

/** The API returns User from GET /me; auth responses may already contain Session. */
function toSession(payload: SessionPayload): Session {
  if ("userId" in payload) return payload;
  const { id, ...user } = payload;
  return { ...user, userId: id };
}

async function request(init?: { method?: string; body?: unknown }): Promise<Session> {
  return toSession(await apiRequest<SessionPayload>("/me", init));
}

export const apiSessionService: SessionService = {
  get(): Promise<Session> {
    return request();
  },

  update(patch: Partial<Session>): Promise<Session> {
    return request({ method: "PATCH", body: patch });
  },

  replace(session: Session): Promise<Session> {
    // The provider sends a complete session, including nulls for cleared fields.
    return request({ method: "PATCH", body: session });
  },
};
