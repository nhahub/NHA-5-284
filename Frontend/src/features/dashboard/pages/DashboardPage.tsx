// filepath: src/features/dashboard/pages/DashboardPage.tsx
import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  CreditCard,
  Sparkles,
  Wallet,
} from "lucide-react";
import type { Account, Transaction } from "@/api/types";
import { Money } from "@/components/Money";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { PageHeaderSkeleton } from "@/components/feedback/skeletons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccounts } from "@/features/accounts/hooks";
import {
  useDashboardStats,
  useGlobalTransactions,
  useSeedDemo,
  type DashboardStats,
} from "@/features/dashboard/hooks";
import { formatAccountNumber, formatDateTime } from "@/lib/format";
import { ICON_STROKE } from "@/lib/constants";
import { scaledToDecimalString, sumScaled, toScaled } from "@/lib/money";
import { cn } from "@/lib/utils";

function DashboardSkeleton() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading dashboard</span>
      <PageHeaderSkeleton />
      <Skeleton className="h-44 w-full rounded-lg" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-lg" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-64 rounded-lg lg:col-span-2" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: typeof Wallet;
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: "success" | "default";
}) {
  return (
    <Card>
      <CardContent className="flex items-start gap-3 p-5">
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-md",
            tone === "success" ? "bg-success/10 text-success" : "bg-accent text-accent-foreground",
          )}
        >
          <Icon size={18} strokeWidth={ICON_STROKE} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{label}</p>
          <div className="mt-1 truncate text-lg font-semibold tabular-nums">{value}</div>
          {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
        </div>
      </CardContent>
    </Card>
  );
}

function HeroCard({ stats }: { stats: DashboardStats }) {
  const currency = stats.currency ?? "EGP";
  const net30 = stats.last30dIncoming - stats.last30dOutgoing;
  const netPositive = net30 >= 0n;
  return (
    <div className="hero-card rounded-lg p-6 text-primary-foreground sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm text-primary-foreground/70">Total balance</p>
          {stats.currency === null ? (
            <p className="font-mono text-3xl font-semibold tabular-nums sm:text-4xl">
              Mixed currencies
            </p>
          ) : (
            <Money
              value={scaledToDecimalString(stats.totalBalance)}
              currency={currency}
              className="font-mono text-3xl font-semibold tabular-nums sm:text-4xl text-primary-foreground"
            />
          )}
          <p className="text-sm text-primary-foreground/70">
            Across {stats.accountsCount} account{stats.accountsCount === 1 ? "" : "s"} ·{" "}
            {stats.transactionCount} transaction{stats.transactionCount === 1 ? "" : "s"}
          </p>
        </div>
        <div className="rounded-md bg-primary-foreground/10 px-3 py-2 text-right">
          <p className="text-xs text-primary-foreground/70">Net last 30 days</p>
          <p
            className={cn(
              "font-mono text-sm font-semibold tabular-nums",
              netPositive ? "text-primary-foreground" : "text-primary-foreground/60",
            )}
          >
            {netPositive ? "+" : "−"}
            {formatScaled(net30)}
          </p>
        </div>
      </div>
    </div>
  );
}

// Formats a scaled bigint as a plain grouped number (no currency symbol).
function formatScaled(scaled: bigint): string {
  const abs = scaled < 0n ? -scaled : scaled;
  const digits = abs.toString().padStart(5, "0");
  const whole = digits.slice(0, -4);
  const fraction = digits.slice(-4).replace(/0+$/, "").padEnd(2, "0");
  return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${fraction}`;
}

function WeeklyChart({ stats }: { stats: DashboardStats }) {
  const max = stats.weekly.reduce(
    (m, b) => {
      const v = b.incoming > b.outgoing ? b.incoming : b.outgoing;
      return v > m ? v : m;
    },
    0n,
  );
  const now = Date.now();
  const oldestLabel = formatWeekLabel(now - 7 * 7 * 24 * 60 * 60 * 1000);
  const newestLabel = formatWeekLabel(now);

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Weekly activity</CardTitle>
        <p className="text-sm text-muted-foreground">
          Money in vs out over the last 8 weeks · {oldestLabel} → {newestLabel}
        </p>
      </CardHeader>
      <CardContent>
        {max === 0n ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No external transfers in this period yet.
          </p>
        ) : (
          <div className="flex h-44 items-end gap-2 sm:gap-3" role="img" aria-label="Weekly in and out bar chart">
            {stats.weekly.map((bucket, i) => {
              const inPct = bucket.incoming === 0n ? 0 : Number((bucket.incoming * 1000n) / max) / 10;
              const outPct = bucket.outgoing === 0n ? 0 : Number((bucket.outgoing * 1000n) / max) / 10;
              return (
                <div key={i} className="flex h-full flex-1 items-end justify-center gap-1">
                  <div
                    className="w-1/2 max-w-4 rounded-t-sm bg-success/80 transition-[height] duration-150"
                    style={{ height: `${Math.max(inPct, bucket.incoming > 0n ? 4 : 0)}%` }}
                    title={`In: ${scaledToDecimalString(bucket.incoming)}`}
                  />
                  <div
                    className="w-1/2 max-w-4 rounded-t-sm bg-muted-foreground/40 transition-[height] duration-150"
                    style={{ height: `${Math.max(outPct, bucket.outgoing > 0n ? 4 : 0)}%` }}
                    title={`Out: ${scaledToDecimalString(bucket.outgoing)}`}
                  />
                </div>
              );
            })}
          </div>
        )}
        <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-success/80" aria-hidden="true" /> In
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-muted-foreground/40" aria-hidden="true" /> Out
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

function formatWeekLabel(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

// Per-account share of the total balance, biggest first.
function AllocationCard({ accounts, currency }: { accounts: readonly Account[]; currency: string }) {
  const total = sumScaled(accounts.map((a) => a.balance));
  const sorted = [...accounts].sort((a, b) => {
    const sa = toScaled(a.balance);
    const sb = toScaled(b.balance);
    return sa > sb ? -1 : sa < sb ? 1 : 0;
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Balance by account</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-secondary">
          {sorted.map((a) => {
            const share = total > 0n ? Number((toScaled(a.balance) * 1000n) / total) / 10 : 0;
            if (share <= 0) return null;
            return (
              <div
                key={a.accountId}
                className="h-full bg-primary"
                style={{ width: `${share}%` }}
                title={`${formatAccountNumber(a.accountNumber)}: ${share.toFixed(1)}%`}
              />
            );
          })}
        </div>
        <ul className="space-y-2.5">
          {sorted.slice(0, 5).map((a) => {
            const share = total > 0n ? Number((toScaled(a.balance) * 1000n) / total) / 10 : 0;
            return (
              <li key={a.accountId} className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate font-mono text-xs tabular-nums text-muted-foreground">
                  {formatAccountNumber(a.accountNumber)}
                </span>
                <span className="flex items-center gap-3">
                  <Money value={a.balance} currency={currency} className="text-sm font-medium" />
                  <span className="w-12 text-right text-xs tabular-nums text-muted-foreground">
                    {share.toFixed(1)}%
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

function RecentActivity({ transactions, ownIds }: { transactions: Transaction[]; ownIds: Set<string> }) {
  const recent = transactions.slice(0, 5);
  if (recent.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No transactions yet — make a transfer or load demo data.
      </p>
    );
  }
  return (
    <ul className="divide-y">
      {recent.map((t) => {
        const outgoing = ownIds.has(t.fromAccountId) && !ownIds.has(t.toAccountId);
        const counterparty = outgoing ? t.toAccountNumber : t.fromAccountNumber;
        return (
          <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <p className="text-sm">
                <span className={outgoing ? "text-foreground" : "text-success"}>
                  {outgoing ? "Sent" : "Received"}
                </span>{" "}
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {formatAccountNumber(counterparty)}
                </span>
              </p>
              <p className="text-xs text-muted-foreground">{formatDateTime(t.createdAt)}</p>
            </div>
            <Money
              value={t.amount}
              currency="EGP"
              tone={outgoing ? "debit" : "credit"}
              className="shrink-0 text-sm font-medium"
            />
          </li>
        );
      })}
    </ul>
  );
}

export function DashboardPage() {
  const accounts = useAccounts();
  const transactions = useGlobalTransactions();
  const seed = useSeedDemo();
  // Hooks must run unconditionally — compute stats before any early return.
  const stats = useDashboardStats(accounts.data ?? [], transactions.data ?? []);

  if (accounts.isLoading || transactions.isLoading) {
    return <DashboardSkeleton />;
  }

  if (accounts.isError || transactions.isError) {
    const error = accounts.error ?? transactions.error;
    return (
      <div className="space-y-6">
        <ErrorState
          error={error}
          title="Couldn't load dashboard"
          onRetry={() => {
            void accounts.refetch();
            void transactions.refetch();
          }}
        />
      </div>
    );
  }

  const accountList = accounts.data ?? [];
  const transactionList = transactions.data ?? [];
  const ownIds = new Set(accountList.map((a) => a.accountId));
  const currency = stats.currency ?? "EGP";
  const hasTransactions = transactionList.length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl leading-8">MY CoOL Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">Your money at a glance.</p>
        </div>
        {!hasTransactions ? (
          <Button variant="outline" onClick={() => seed.mutate()} disabled={seed.isPending}>
            <Sparkles size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
            {seed.isPending ? "Loading…" : "Load demo data"}
          </Button>
        ) : null}
      </div>

      {accountList.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="Your dashboard is empty"
          description="Open an account or load demo data to see balances, activity, and insights."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild>
                <Link to="/accounts">Open an account</Link>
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
          <HeroCard stats={stats} />

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              icon={CreditCard}
              label="Accounts"
              value={stats.accountsCount}
              hint="EGP accounts"
            />
            <StatCard
              icon={ArrowLeftRight}
              label="Transactions · 30d"
              value={stats.last30dCount}
              hint="external moves only"
            />
            <StatCard
              icon={ArrowDownToLine}
              label="Money in · 30d"
              tone="success"
              value={
                <Money
                  value={scaledToDecimalString(stats.last30dIncoming)}
                  currency={currency}
                  tone="credit"
                  className="text-lg font-semibold"
                />
              }
            />
            <StatCard
              icon={ArrowUpFromLine}
              label="Money out · 30d"
              value={
                <Money
                  value={scaledToDecimalString(stats.last30dOutgoing)}
                  currency={currency}
                  tone="debit"
                  className="text-lg font-semibold"
                />
              }
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <WeeklyChart stats={stats} />
            <div className="space-y-4">
              <AllocationCard accounts={accountList} currency={currency} />
              <Card>
                <CardHeader>
                  <CardTitle>Recent activity</CardTitle>
                </CardHeader>
                <CardContent>
                  <RecentActivity transactions={transactionList} ownIds={ownIds} />
                  {hasTransactions ? (
                    <Button asChild variant="ghost" size="sm" className="mt-2 w-full">
                      <Link to="/accounts">View all accounts</Link>
                    </Button>
                  ) : null}
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
