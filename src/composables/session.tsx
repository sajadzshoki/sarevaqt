import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { authService, sessionService } from "@/services";
import type { Session } from "@/types/models";
import { completeSession, guestSession } from "@/services/session/defaults";
import { createResource, useResource } from "./resource";

const resource = createResource(() => sessionService.get());

interface SessionContextValue {
  session: Session;
  /** Session, role and selected city are the only truly shared state (D15). */
  update: (patch: Partial<Session>) => void;
  /** Replace the whole session after login/onboarding, without retaining another account's fields. */
  replace: (session: Session) => void;
  logout: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const initial = useResource(resource);
  const [session, setSession] = useState<Session>(initial);

  const update = useCallback((patch: Partial<Session>) => {
    setSession((current) => ({ ...current, ...patch }));
    void sessionService.update(patch);
  }, []);

  const replace = useCallback((next: Session) => {
    const replacement = completeSession(next);
    setSession(replacement);
    void sessionService.replace(replacement);
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    replace(guestSession());
  }, [replace]);

  return (
    <SessionContext.Provider value={{ session, update, replace, logout }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) throw new Error("useSession must be used inside SessionProvider");
  return context;
}
