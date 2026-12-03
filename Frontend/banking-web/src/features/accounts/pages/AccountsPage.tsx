// filepath: src/features/accounts/pages/AccountsPage.tsx
import { Link } from "react-router-dom";
import { ArrowLeftRight, Landmark, Plus, Sparkles } from "lucide-react";
import type { Account } from "@/api/types";
import { CopyButton } from "@/components/CopyButton";
import { Money } from "@/components/Money";
import { PageHeaderSkeleton } from "@/components/feedback/skeletons";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { DepositDialog } from "@/features/accounts/components/DepositDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccounts, useCreateAccount } from "@/features/accounts/hooks";
import { useGlobalTransactions, useSeedDemo } from "@/features/dashboard/hooks";
import { formatAccountNumber, formatDate } from "@/lib/format";
import { ICON_STROKE } from "@/lib/constants";
import { scaledToDecimalString, sumScaled } from "@/lib/money";
import { cn } from "@/lib/utils";

function AccountsSkeleton() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading accounts</span>
      <PageHeaderSkeleton />
      <Skeleton className="h-20 w-full rounded-lg" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-44 rounded-lg" />
        <Skeleton className="h-44 rounded-lg" />
      </div>
    </div>
  );
}

function singleCurrency(accounts: readonly Account[]): string | null {
  const first = accounts[0];
  if (first === undefined) return null;
  return accounts.every((a) => a.currency === first.currency) ? first.currency : null;
}

function AccountCard({ account }: { account: Account }) {
  return (
    <Card className="flex flex-col">
      <CardContent className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Account number</p>
            <div className="mt-1 flex items-center gap-1">
              <span className="font-mono text-sm tabular-nums">
                {formatAccountNumber(account.accountNumber)}
              </span>
              <CopyButton value={account.accountNumber} label="account number" />
            </div>
          </div>
          <span className="rounded-md bg-secondary px-2 py-1 text-xs font-medium text-secondary-foreground">
            {account.currency}
          </span>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">Balance</p>
          <Money value={account.balance} currency={account.currency} className="mt-1 block text-[28px] font-medium leading-9" />
        </div>

        <p className="text-xs text-muted-foreground">Opened {formatDate(account.createdAt)}</p>

        <div className="mt-auto flex flex-wrap gap-2 pt-2">
          <Button asChild size="sm">
            <Link to={`/accounts/${account.accountId}`}>View transactions</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to={`/transfer?from=${account.accountId}`}>
              <ArrowLeftRight size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
              Transfer
            </Link>
          </Button>
          <DepositDialog account={account} />
        </div>
      </CardContent>
    </Card>
  );
}

export function AccountsPage() {
  const accounts = useAccounts();
  const transactions = useGlobalTransactions();
  const createAccount = useCreateAccount();
  const seed = useSeedDemo();
  const showDemoButton = transactions.isSuccess && (transactions.data ?? []).length === 0;

  if (accounts.isLoading) {
    return <AccountsSkeleton />;
  }

  if (accounts.isError) {
    return (
      <div className="space-y-6">
        <PageHeaderSkeleton />
        <ErrorState error={accounts.error} onRetry={() => void accounts.refetch()} />
      </div>
    );
  }

  const list = accounts.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl leading-8">Accounts</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {list.length === 0 ? "No accounts yet" : `${list.length} account${list.length === 1 ? "" : "s"}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {showDemoButton ? (
            <Button variant="outline" onClick={() => seed.mutate()} disabled={seed.isPending}>
              <Sparkles size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
              {seed.isPending ? "Loading…" : "Load demo data"}
            </Button>
          ) : null}
          <Button onClick={() => createAccount.mutate()} disabled={createAccount.isPending}>
            <Plus size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
            {createAccount.isPending ? "Opening…" : "Open new account"}
          </Button>
        </div>
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={Landmark}
          title="You don't have an account yet"
          description="Open an EGP account to start sending and receiving money."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => createAccount.mutate()} disabled={createAccount.isPending}>
                {createAccount.isPending ? "Opening…" : "Open your first account"}
              </Button>
              <Button variant="outline" onClick={() => seed.mutate()} disabled={seed.isPending}>
                <Sparkles size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
                {seed.isPending ? "Loading…" : "Load demo data"}
              </Button>
            </div>
          }
        />
      ) : (
        <>
          {(() => {
            const currency = singleCurrency(list);
            if (currency === null) return null;
            const total = sumScaled(list.map((a) => a.balance));
            return (
              <div className="flex items-center justify-between gap-4 rounded-lg border bg-card px-5 py-4">
                <span className="text-sm text-muted-foreground">Total balance</span>
                <Money value={scaledToDecimalString(total)} currency={currency} className="text-lg font-medium" />
              </div>
            );
          })()}

          <div className={cn("grid gap-4", list.length > 1 && "sm:grid-cols-2")}>
            {list.map((account) => (
              <AccountCard key={account.accountId} account={account} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
