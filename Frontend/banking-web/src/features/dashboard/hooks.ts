// filepath: src/features/dashboard/hooks.ts
import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { isApiError } from "@/api/errors";
import type { Account, Transaction } from "@/api/types";
import { fetchAllTransactions, seedDemoData } from "@/features/dashboard/api";
import { parseApiDate } from "@/lib/format";
import { sumScaled, toScaled } from "@/lib/money";

export const allTransactionsQueryKey = ["transactions", "all"] as const;

export function useGlobalTransactions() {
  return useQuery({
    queryKey: allTransactionsQueryKey,
    queryFn: ({ signal }) => fetchAllTransactions(signal),
  });
}

export function useSeedDemo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => seedDemoData(),
    onSuccess: (result) => {
      void queryClient.invalidateQueries();
      toast.success(
        `Demo data loaded: ${result.accountsCreated} account(s), ${result.transactionsCreated} transactions.`,
      );
    },
    onError: (error) => {
      toast.error(isApiError(error) ? error.message : "Couldn't load demo data. Please try again.");
    },
  });
}

const WINDOW_DAYS = 30;
const WEEK_COUNT = 8;

export interface WeekBucket {
  incoming: bigint;
  outgoing: bigint;
}

export interface DashboardStats {
  totalBalance: bigint;
  currency: string | null; // null when accounts use mixed currencies
  accountsCount: number;
  transactionCount: number;
  last30dIncoming: bigint;
  last30dOutgoing: bigint;
  last30dCount: number;
  weekly: WeekBucket[]; // oldest -> newest, WEEK_COUNT entries
}

// All money math is bigint-scaled; transactions carry no currency so totals are
// only meaningful while every account shares one currency (always "EGP" today).
export function computeDashboardStats(
  accounts: readonly Account[],
  transactions: readonly Transaction[],
  now: number = Date.now(),
): DashboardStats {
  const ownIds = new Set(accounts.map((a) => a.accountId));
  const first = accounts[0];
  const singleCurrency =
    first !== undefined && accounts.every((a) => a.currency === first.currency) ? first.currency : null;

  const totalBalance = singleCurrency === null ? 0n : sumScaled(accounts.map((a) => a.balance));

  const weekly: WeekBucket[] = Array.from({ length: WEEK_COUNT }, () => ({
    incoming: 0n,
    outgoing: 0n,
  }));

  let last30dIncoming = 0n;
  let last30dOutgoing = 0n;
  let last30dCount = 0;
  const cutoff = now - WINDOW_DAYS * 24 * 60 * 60 * 1000;

  for (const t of transactions) {
    const time = parseApiDate(t.createdAt).getTime();
    if (Number.isNaN(time)) continue;

    const fromOwn = ownIds.has(t.fromAccountId);
    const toOwn = ownIds.has(t.toAccountId);
    // Transfers between two of the user's own accounts are internal moves.
    const incoming = toOwn && !fromOwn;
    const outgoing = fromOwn && !toOwn;
    if (!incoming && !outgoing) continue;

    const amount = toScaled(t.amount);
    const daysAgo = (now - time) / (24 * 60 * 60 * 1000);
    const weekIndex = Math.floor(daysAgo / 7);
    if (weekIndex >= 0 && weekIndex < WEEK_COUNT) {
      const bucket = weekly[WEEK_COUNT - 1 - weekIndex];
      if (bucket !== undefined) {
        if (incoming) bucket.incoming += amount;
        if (outgoing) bucket.outgoing += amount;
      }
    }

    if (time >= cutoff) {
      last30dCount++;
      if (incoming) last30dIncoming += amount;
      if (outgoing) last30dOutgoing += amount;
    }
  }

  return {
    totalBalance,
    currency: singleCurrency,
    accountsCount: accounts.length,
    transactionCount: transactions.length,
    last30dIncoming,
    last30dOutgoing,
    last30dCount,
    weekly,
  };
}

export function useDashboardStats(
  accounts: readonly Account[],
  transactions: readonly Transaction[],
): DashboardStats {
  return useMemo(() => computeDashboardStats(accounts, transactions), [accounts, transactions]);
}
