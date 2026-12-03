// filepath: src/features/auth/api.ts
import { request } from "@/api/client";
import type {
  LoginRequest,
  LoginResponse,
  MeResponse,
  RegisterRequest,
  RegisterResponse,
} from "@/api/types";

export function login(body: LoginRequest): Promise<LoginResponse> {
  return request<LoginResponse>("/auth/login", { method: "POST", body, auth: false });
}

export function register(body: RegisterRequest): Promise<RegisterResponse> {
  return request<RegisterResponse>("/auth/register", { method: "POST", body, auth: false });
}

export function fetchMe(signal?: AbortSignal): Promise<MeResponse> {
  return request<MeResponse>("/auth/me", { signal });
}
