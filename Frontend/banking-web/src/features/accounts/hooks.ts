// filepath: src/features/accounts/hooks.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { isApiError } from "@/api/errors";
import { createAccount, depositToAccount, fetchAccounts, lookupAccount } from "@/features/accounts/api";
import { allTransactionsQueryKey } from "@/features/dashboard/hooks";

export const accountsQueryKey = ["accounts"] as const;

export function useAccounts() {
  return useQuery({
    queryKey: accountsQueryKey,
    queryFn: ({ signal }) => fetchAccounts(signal),
  });
}

export function useCreateAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => createAccount(),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: accountsQueryKey });
      toast.success(`Account ${created.accountNumber} opened.`);
    },
    onError: (error) => {
      toast.error(isApiError(error) ? error.message : "Couldn't open the account. Please try again.");
    },
  });
}

export function useDepositAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ accountId, amount }: { accountId: string; amount: number }) =>
      depositToAccount(accountId, amount),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: accountsQueryKey });
      void queryClient.invalidateQueries({
        queryKey: ["accounts", variables.accountId, "transactions"],
      });
      void queryClient.invalidateQueries({ queryKey: allTransactionsQueryKey });
    },
  });
}

// accountNumber must already be normalized (trimmed). Pass null to disable.
export function useAccountLookup(accountNumber: string | null) {
  return useQuery({
    queryKey: ["accounts", "lookup", accountNumber] as const,
    queryFn: ({ signal }) => {
      if (accountNumber === null) {
        // Unreachable: enabled is false for null, kept for type narrowing.
        throw new Error("Lookup requires an account number");
      }
      return lookupAccount(accountNumber, signal);
    },
    enabled: accountNumber !== null && accountNumber !== "",
    // Global retry policy already skips 404; "no such account" is an expected answer.
  });
}
