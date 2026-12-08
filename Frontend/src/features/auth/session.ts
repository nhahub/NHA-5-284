// filepath: src/features/auth/session.ts
import { useSyncExternalStore } from "react";
import { STORAGE_KEYS } from "@/lib/constants";
import { parseApiDate } from "@/lib/format";

export interface Session {
  token: string;
  expiresAt: string;
}

// expiresAt may arrive without a timezone suffix; parseApiDate treats it as UTC.
export function isSessionValid(session: Session): boolean {
  return parseApiDate(session.expiresAt).getTime() > Date.now();
}

function parseSession(raw: string): Session | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null) return null;
  if (!("token" in parsed) || !("expiresAt" in parsed)) return null;
  const { token, expiresAt } = parsed;
  if (typeof token !== "string" || token === "") return null;
  if (typeof expiresAt !== "string") return null;
  return { token, expiresAt };
}

function removeStoredSession(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.session);
  } catch {
    /* storage unavailable */
  }
}

function loadSession(): Session | null {
  let raw: string | null;
  try {
    raw = localStorage.getItem(STORAGE_KEYS.session);
  } catch {
    return null;
  }
  if (raw === null) return null;

  const session = parseSession(raw);
  if (session === null || !isSessionValid(session)) {
    removeStoredSession();
    return null;
  }
  return session;
}

let snapshot: Session | null = loadSession();
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

export function getSession(): Session | null {
  return snapshot;
}

export function setSession(session: Session): void {
  snapshot = session;
  try {
    localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session));
  } catch {
    /* storage unavailable: session lives in memory for this page load */
  }
  emit();
}

export function clearSession(): void {
  snapshot = null;
  removeStoredSession();
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Keep tabs in sync (login/logout in another tab).
window.addEventListener("storage", (event) => {
  if (event.key === STORAGE_KEYS.session || event.key === null) {
    snapshot = loadSession();
    emit();
  }
});

export function useSession(): Session | null {
  return useSyncExternalStore(subscribe, getSession, getSession);
}
