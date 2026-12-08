// filepath: src/features/transactions/hooks.ts
import { useQuery } from "@tanstack/react-query";
import { fetchTransactions } from "@/features/transactions/api";

export function useAccountTransactions(accountId: string | null) {
  return useQuery({
    queryKey: ["accounts", accountId, "transactions"] as const,
    queryFn: ({ signal }) => {
      if (accountId === null) {
        // Unreachable: enabled is false for null, kept for type narrowing.
        throw new Error("Transactions require an account id");
      }
      return fetchTransactions(accountId, signal);
    },
    enabled: accountId !== null,
  });
}
