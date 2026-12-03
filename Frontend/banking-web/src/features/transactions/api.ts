// filepath: src/features/transactions/api.ts
import { request } from "@/api/client";
import type { Transaction } from "@/api/types";

export function fetchTransactions(accountId: string, signal?: AbortSignal): Promise<Transaction[]> {
  return request<Transaction[]>(`/accounts/${encodeURIComponent(accountId)}/transactions`, { signal });
}
