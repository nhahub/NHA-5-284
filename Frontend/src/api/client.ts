// filepath: src/api/client.ts
import { API_BASE } from "@/lib/constants";
import { getSession, isSessionValid } from "@/features/auth/session";
import { ApiError, parseApiError } from "@/api/errors";

const REQUEST_TIMEOUT_MS = 15_000;

export interface RequestOptions {
  method?: "GET" | "POST";
  body?: unknown;
  auth?: boolean;
  signal?: AbortSignal;
}

type UnauthorizedHandler = () => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;

// Registered once from AuthProvider; avoids a circular import between api and auth.
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

function notifyUnauthorized(): void {
  unauthorizedHandler?.();
}

function parseJsonOrNull(text: string): unknown {
  if (text.trim() === "") return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, auth = true, signal } = options;
  const headers = new Headers({ Accept: "application/json" });

  if (auth) {
    const session = getSession();
    if (session === null || !isSessionValid(session)) {
      notifyUnauthorized();
      throw parseApiError(401, null);
    }
    headers.set("Authorization", `Bearer ${session.token}`);
  }

  let payload: string | undefined;
  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
    payload = JSON.stringify(body);
  }

  const controller = new AbortController();
  const forwardAbort = (): void => controller.abort();
  if (signal) {
    if (signal.aborted) {
      controller.abort();
    } else {
      signal.addEventListener("abort", forwardAbort, { once: true });
    }
  }
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  let text: string;
  try {
    response = await fetch(API_BASE + path, {
      method,
      headers,
      body: payload,
      signal: controller.signal,
    });
    text = await response.text();
  } catch (error) {
    // Caller-initiated cancellation (e.g. TanStack Query) is not a network failure.
    if (signal?.aborted) throw error;
    throw parseApiError(0, null);
  } finally {
    window.clearTimeout(timeoutId);
    signal?.removeEventListener("abort", forwardAbort);
  }

  if (!response.ok) {
    const apiError = parseApiError(response.status, parseJsonOrNull(text));
    // A 401 from an unauthenticated call (login) is bad credentials, not an expired session.
    if (response.status === 401 && auth) {
      notifyUnauthorized();
    }
    throw apiError;
  }

  if (text.trim() === "") {
    throw new ApiError(response.status, "unknown", "The server returned an empty response.", null);
  }

  try {
    // DTO shapes are trusted per the backend contract.
    return JSON.parse(text);
  } catch {
    throw new ApiError(response.status, "unknown", "The server returned an unreadable response.", null);
  }
}
