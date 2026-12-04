// filepath: src/features/auth/AuthProvider.tsx
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { setUnauthorizedHandler } from "@/api/client";
import { clearSession, setSession, useSession, type Session } from "@/features/auth/session";
import { parseApiDate } from "@/lib/format";

export type SessionEndReason = "expired" | "signed_out" | null;

interface AuthContextValue {
  session: Session | null;
  isAuthenticated: boolean;
  endedReason: SessionEndReason;
  signIn: (session: Session) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// setTimeout cannot exceed ~24.8 days; longer-lived tokens rely on the request pre-check instead.
const MAX_TIMER_MS = 2_147_483_647;

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const session = useSession();
  const [endedReason, setEndedReason] = useState<SessionEndReason>(null);
  // Single-flight guard: reset when a new session is established.
  const sessionEnding = useRef(false);

  const handleUnauthorized = useCallback(() => {
    if (sessionEnding.current) return;
    sessionEnding.current = true;
    clearSession();
    queryClient.clear();
    setEndedReason("expired");
    toast.error("Your session expired. Please log in again.");
    // ProtectedRoute performs the redirect to /login?reason=expired.
  }, [queryClient]);

  // Layout effect so the handler exists before any child effect starts a request.
  useLayoutEffect(() => {
    setUnauthorizedHandler(handleUnauthorized);
    return () => setUnauthorizedHandler(null);
  }, [handleUnauthorized]);

  // Expire proactively when the token's expiry time is reached.
  useEffect(() => {
    if (session === null) return undefined;
    const remaining = parseApiDate(session.expiresAt).getTime() - Date.now();
    if (Number.isNaN(remaining) || remaining > MAX_TIMER_MS) return undefined;
    const timer = window.setTimeout(handleUnauthorized, Math.max(remaining, 0));
    return () => window.clearTimeout(timer);
  }, [session, handleUnauthorized]);

  const signIn = useCallback((next: Session) => {
    sessionEnding.current = false;
    setEndedReason(null);
    setSession(next);
  }, []);

  const logout = useCallback(() => {
    // Block stray unauthorized notices from in-flight work after an intentional logout.
    sessionEnding.current = true;
    clearSession();
    queryClient.clear();
    setEndedReason("signed_out");
    // ProtectedRoute redirects to /login.
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({ session, isAuthenticated: session !== null, endedReason, signIn, logout }),
    [session, endedReason, signIn, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
