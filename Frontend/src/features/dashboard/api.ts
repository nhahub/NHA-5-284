// filepath: src/features/dashboard/api.ts
import { request } from "@/api/client";
import type { SeedDemoResponse, Transaction } from "@/api/types";

// GET /transactions returns the caller's transactions across all accounts (max 200).
export function fetchAllTransactions(signal?: AbortSignal): Promise<Transaction[]> {
  return request<Transaction[]>("/transactions", { signal });
}

export function seedDemoData(): Promise<SeedDemoResponse> {
  return request<SeedDemoResponse>("/demo/seed", { method: "POST" });
}
