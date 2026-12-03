// filepath: src/features/transactions/pages/AccountDetailPage.tsx
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowLeftRight, Inbox } from "lucide-react";
import { isApiError } from "@/api/errors";
import type { Transaction } from "@/api/types";
import { CopyButton } from "@/components/CopyButton";
import { Money } from "@/components/Money";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { PageHeaderSkeleton } from "@/components/feedback/skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAccounts } from "@/features/accounts/hooks";
import { DepositDialog } from "@/features/accounts/components/DepositDialog";
import { useAccountTransactions } from "@/features/transactions/hooks";
import { formatAccountNumber, formatDateTime } from "@/lib/format";
import { ICON_STROKE } from "@/lib/constants";
import { cn } from "@/lib/utils";

type DirectionFilter = "all" | "in" | "out";

function DetailSkeleton() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading account</span>
      <Skeleton className="h-4 w-24" />
      <Card>
        <CardContent className="space-y-3 p-5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-10 w-40" />
        </CardContent>
      </Card>
      <PageHeaderSkeleton />
      <Skeleton className="h-10 w-64 rounded-md" />
      <div className="space-y-2">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-11 w-full rounded-md" />
        ))}
      </div>
    </div>
  );
}

function AccountNotFound() {
  return (
    <Card>
      <CardContent className="flex flex-col items-start gap-4 p-6">
        <div className="space-y-1">
          <h1 className="text-lg">Account not found</h1>
          <p className="text-sm text-muted-foreground">
            This account doesn't exist or isn't linked to your profile.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/accounts">Back to accounts</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

function TransactionsError({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  if (isApiError(error) && error.kind === "not_found") {
    return <AccountNotFound />;
  }
  if (isApiError(error) && error.kind === "forbidden") {
    return (
      <Card>
        <CardContent className="space-y-1 p-6">
          <h2 className="text-lg">This account isn't yours</h2>
          <p className="text-sm text-muted-foreground">
            You can only view transactions for your own accounts.
          </p>
        </CardContent>
      </Card>
    );
  }
  return <ErrorState error={error} title="Couldn't load transactions" onRetry={onRetry} />;
}

function StatusBadge({ status }: { status: string }) {
  if (status === "Completed") {
    return <Badge variant="success">{status}</Badge>;
  }
  return <Badge variant="secondary">{status}</Badge>;
}

function TransactionRow({
  transaction,
  accountId,
  currency,
}: {
  transaction: Transaction;
  accountId: string;
  currency: string;
}) {
  const outgoing = transaction.fromAccountId === accountId;
  const counterparty = outgoing ? transaction.toAccountNumber : transaction.fromAccountNumber;
  return (
    <li className="flex flex-col gap-1.5 border-b px-1 py-3 last:border-b-0 md:grid md:h-11 md:grid-cols-[170px_1fr_auto_auto] md:items-center md:gap-4 md:px-3 md:py-0">
      <span className="text-sm text-muted-foreground">{formatDateTime(transaction.createdAt)}</span>
      <span className="flex min-w-0 items-center gap-2 text-sm">
        <span className={cn("shrink-0", outgoing ? "text-foreground" : "text-success")}>
          {outgoing ? "Sent" : "Received"}
        </span>
        <span className="truncate font-mono text-xs tabular-nums text-muted-foreground">
          {formatAccountNumber(counterparty)}
        </span>
      </span>
      <Money
        value={transaction.amount}
        currency={currency}
        tone={outgoing ? "debit" : "credit"}
        className="text-sm font-medium md:text-right"
      />
      <span className="md:justify-self-end">
        <StatusBadge status={transaction.status} />
      </span>
    </li>
  );
}

export function AccountDetailPage() {
  const { accountId } = useParams();
  const [filter, setFilter] = useState<DirectionFilter>("all");

  const accounts = useAccounts();
  const account =
    accountId === undefined
      ? undefined
      : (accounts.data ?? []).find((a) => a.accountId === accountId);

  // Only fetch transactions once the account is confirmed to be ours.
  const transactions = useAccountTransactions(account === undefined ? null : account.accountId);

  if (accounts.isLoading || accountId === undefined) {
    return <DetailSkeleton />;
  }

  if (accounts.isError) {
    return (
      <div className="space-y-6">
        <ErrorState error={accounts.error} title="Couldn't load accounts" onRetry={() => void accounts.refetch()} />
      </div>
    );
  }

  if (account === undefined) {
    return <AccountNotFound />;
  }

  const all = transactions.data ?? [];
  const filtered =
    filter === "all"
      ? all
      : all.filter((t) => (filter === "out" ? t.fromAccountId === account.accountId : t.toAccountId === account.accountId));

  return (
    <div className="space-y-6">
      <Link
        to="/accounts"
        className="inline-flex items-center gap-1.5 rounded-sm text-sm text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
        Accounts
      </Link>

      <Card>
        <CardContent className="flex flex-wrap items-end justify-between gap-4 p-5">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Account number</p>
            <div className="flex items-center gap-1">
              <span className="font-mono text-sm tabular-nums">
                {formatAccountNumber(account.accountNumber)}
              </span>
              <CopyButton value={account.accountNumber} label="account number" />
            </div>
            <Money
              value={account.balance}
              currency={account.currency}
              className="mt-2 block text-[28px] font-medium leading-9"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <DepositDialog account={account} size="default" />
            <Button asChild>
              <Link to={`/transfer?from=${account.accountId}`}>
                <ArrowLeftRight size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
                Transfer from this account
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg">Transactions</h2>
          <Tabs
            value={filter}
            onValueChange={(v) => {
              if (v === "all" || v === "in" || v === "out") setFilter(v);
            }}
          >
            <TabsList aria-label="Filter transactions">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="in">Incoming</TabsTrigger>
              <TabsTrigger value="out">Outgoing</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {transactions.isLoading ? (
          <div className="space-y-2" role="status">
            <span className="sr-only">Loading transactions</span>
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-11 w-full rounded-md" />
            ))}
          </div>
        ) : transactions.isError ? (
          <TransactionsError error={transactions.error} onRetry={() => void transactions.refetch()} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title={all.length === 0 ? "No transactions yet" : "No matching transactions"}
            description={
              all.length === 0
                ? "Transfers to and from this account will show up here."
                : "Try a different filter."
            }
            action={
              all.length === 0 ? (
                <Button asChild variant="outline" size="sm">
                  <Link to={`/transfer?from=${account.accountId}`}>Make a transfer</Link>
                </Button>
              ) : undefined
            }
          />
        ) : (
          <Card>
            <CardContent className="p-0">
              <div className="hidden border-b px-3 py-2 text-xs font-medium text-muted-foreground md:grid md:grid-cols-[170px_1fr_auto_auto] md:gap-4">
                <span>Date</span>
                <span>Counterparty</span>
                <span className="text-right">Amount</span>
                <span className="justify-self-end">Status</span>
              </div>
              <ul>
                {filtered.map((t) => (
                  <TransactionRow
                    key={t.id}
                    transaction={t}
                    accountId={account.accountId}
                    currency={account.currency}
                  />
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
}
