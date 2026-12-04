// filepath: src/api/errors.ts
export type ApiErrorKind =
  | "network"
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "validation"
  | "server"
  | "unknown";

export class ApiError extends Error {
  readonly status: number; // 0 for network/timeout
  readonly kind: ApiErrorKind;
  readonly serverMessage: string | null; // raw message/error string from body, if any

  constructor(status: number, kind: ApiErrorKind, message: string, serverMessage: string | null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.kind = kind;
    this.serverMessage = serverMessage;
  }
}

function kindFromStatus(status: number): ApiErrorKind {
  if (status === 0) return "network";
  if (status === 401) return "unauthorized";
  if (status === 403) return "forbidden";
  if (status === 404) return "not_found";
  if (status === 409) return "conflict";
  if (status === 400 || status === 422) return "validation";
  if (status >= 500) return "server";
  return "unknown";
}

function defaultMessage(kind: ApiErrorKind): string {
  switch (kind) {
    case "network":
      return "Can't reach the server. Check your connection and try again.";
    case "unauthorized":
      return "Your session has expired. Please log in again.";
    case "forbidden":
      return "You don't have access to this resource.";
    case "not_found":
      return "We couldn't find what you were looking for.";
    case "server":
      return "Something went wrong on our side. Please try again.";
    case "conflict":
    case "validation":
    case "unknown":
      return "Unexpected error.";
  }
}

// Auth endpoints use { message }, the rest use { error }; both are handled.
function extractServerMessage(body: unknown): string | null {
  if (typeof body !== "object" || body === null) return null;
  if ("message" in body && typeof body.message === "string" && body.message.trim() !== "") {
    return body.message;
  }
  if ("error" in body && typeof body.error === "string" && body.error.trim() !== "") {
    return body.error;
  }
  return null;
}

export function parseApiError(status: number, body: unknown): ApiError {
  const kind = kindFromStatus(status);
  const serverMessage = extractServerMessage(body);
  return new ApiError(status, kind, serverMessage ?? defaultMessage(kind), serverMessage);
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError;
}
