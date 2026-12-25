import { updateMockAccountProfile } from "@/mocks/authAccounts";
import { readJson, writeJson } from "@/mocks/store";
import type { Session } from "@/types/models";
import type { SessionService, MaybePromise } from "../types";
import { completeSession, guestSession } from "./defaults";

const DEFAULT: Session = guestSession();

export const mockSessionService: SessionService = {
  get(): MaybePromise<Session> {
    return readJson<Session>("session", DEFAULT);
  },

  update(patch: Partial<Session>): MaybePromise<Session> {
    const next: Session = { ...readJson<Session>("session", DEFAULT), ...patch };
    writeJson("session", next);
    updateMockAccountProfile(next);
    return next;
  },

  replace(session: Session): MaybePromise<Session> {
    const next = completeSession(session);
    writeJson("session", next);
    updateMockAccountProfile(next);
    return next;
  },
};
