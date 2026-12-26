import type { Session } from "@/types/models";
import type { SessionService } from "../types";

type ApiUser = Omit<Session, "userId"> & { id: string };
type SessionPayload = Session | ApiUser;

/** The API returns User from GET /me; auth responses may already contain Session. */
function toSession(payload: SessionPayload): Session {
  if ("userId" in payload) return payload;
  const { id, ...user } = payload;
  return { ...user, userId: id };
}

async function request(init?: RequestInit): Promise<Session> {
  const response = await fetch("/api/me", {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  if (!response.ok) throw new Error(`session: ${response.status}`);
  return toSession((await response.json()) as SessionPayload);
}

export const apiSessionService: SessionService = {
  get(): Promise<Session> {
    return request();
  },

  update(patch: Partial<Session>): Promise<Session> {
    return request({
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },

  replace(session: Session): Promise<Session> {
    // The provider sends a complete session, including nulls for cleared fields.
    return request({
      method: "PATCH",
      body: JSON.stringify(session),
    });
  },
};
