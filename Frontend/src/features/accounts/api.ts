// filepath: src/features/accounts/api.ts
import { request } from "@/api/client";
import type {
  Account,
  AccountLookupResponse,
  CreateAccountResponse,
  DepositResponse,
} from "@/api/types";

// POST /accounts sends no body.
export function createAccount(): Promise<CreateAccountResponse> {
  return request<CreateAccountResponse>("/accounts", { method: "POST" });
}

export function fetchAccounts(signal?: AbortSignal): Promise<Account[]> {
  return request<Account[]>("/accounts", { signal });
}

export function depositToAccount(accountId: string, amount: number): Promise<DepositResponse> {
  return request<DepositResponse>(`/accounts/${encodeURIComponent(accountId)}/deposit`, {
    method: "POST",
    body: { amount },
  });
}

export function lookupAccount(accountNumber: string, signal?: AbortSignal): Promise<AccountLookupResponse> {
  return request<AccountLookupResponse>(
    `/accounts/lookup?accountNumber=${encodeURIComponent(accountNumber)}`,
    { signal },
  );
}
