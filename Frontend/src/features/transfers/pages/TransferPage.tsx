// filepath: src/features/transfers/pages/TransferPage.tsx
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { Link, useSearchParams } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Landmark, Send } from "lucide-react";
import { toast } from "sonner";
import { isApiError } from "@/api/errors";
import type { Account, TransferRequest } from "@/api/types";
import { CopyButton } from "@/components/CopyButton";
import { Money } from "@/components/Money";
import { FormField } from "@/components/FormField";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { PageHeaderSkeleton } from "@/components/feedback/skeletons";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccountLookup, useAccounts } from "@/features/accounts/hooks";
import { useCreateTransfer } from "@/features/transfers/hooks";
import { mapTransferError, type TransferErrorOutcome } from "@/features/transfers/errors";
import { makeTransferSchema, type TransferFormValues } from "@/features/transfers/schemas";
import { formatAccountNumber } from "@/lib/format";
import { formatScaledMoney, toScaled } from "@/lib/money";
import { ICON_STROKE } from "@/lib/constants";

const LOOKUP_DEBOUNCE_MS = 400;

// Displayed account numbers are grouped with spaces; lookups use the raw digits.
function normalizeAccountNumber(value: string): string {
  return value.trim().replace(/\s+/g, "");
}

function TransferSkeleton() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading transfer form</span>
      <PageHeaderSkeleton />
      <Card>
        <CardContent className="space-y-4 p-5">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-36" />
        </CardContent>
      </Card>
    </div>
  );
}

interface TransferResult {
  transactionId: string;
  fromAccountId: string;
  toAccountNumber: string;
  amount: string;
  currency: string;
}

function LookupHint({
  accountNumber,
  lookup,
}: {
  accountNumber: string;
  lookup: ReturnType<typeof useAccountLookup>;
}) {
  if (accountNumber === "") return null;

  let content: ReactNode = null;
  if (lookup.isPending) {
    content = <span className="text-muted-foreground">Checking account…</span>;
  } else if (lookup.isSuccess && lookup.data !== undefined) {
    content = (
      <span className="text-success">
        Account found:{" "}
        <span className="font-mono tabular-nums">{formatAccountNumber(lookup.data.accountNumber)}</span>
      </span>
    );
  } else if (lookup.isError) {
    content = isApiError(lookup.error) && lookup.error.kind === "not_found" ? (
      <span className="text-muted-foreground">No account with this number</span>
    ) : (
      <span className="text-destructive">{lookup.error.message}</span>
    );
  }

  if (content === null) return null;
  return <p className="text-xs">{content}</p>;
}

function TransferForm({ accounts, initialFrom }: { accounts: Account[]; initialFrom: string }) {
  const transfer = useCreateTransfer();

  const schema = useMemo(() => makeTransferSchema(accounts), [accounts]);
  const resolver = useMemo(() => zodResolver(schema), [schema]);

  const {
    register,
    handleSubmit,
    control,
    setError,
    watch,
    reset,
    formState: { errors },
  } = useForm<TransferFormValues>({
    resolver,
    defaultValues: { fromAccountId: initialFrom, toAccountNumber: "", amount: "" },
  });

  const fromAccountId = watch("fromAccountId");
  const toAccountNumber = watch("toAccountNumber");

  const [debouncedNumber, setDebouncedNumber] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedNumber(normalizeAccountNumber(toAccountNumber)),
      LOOKUP_DEBOUNCE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [toAccountNumber]);

  const lookup = useAccountLookup(debouncedNumber === "" ? null : debouncedNumber);
  const lookupVerified =
    lookup.isSuccess &&
    lookup.data !== undefined &&
    debouncedNumber !== "" &&
    lookup.data.accountNumber === debouncedNumber;

  const [review, setReview] = useState<TransferFormValues | null>(null);
  const [dialogError, setDialogError] = useState<TransferErrorOutcome | null>(null);
  const [networkErrorFrom, setNetworkErrorFrom] = useState<string | null>(null);
  const [result, setResult] = useState<TransferResult | null>(null);

  const selectedSource = accounts.find((a) => a.accountId === fromAccountId);

  const onReview = handleSubmit((values) => {
    setDialogError(null);
    const trimmedTo = normalizeAccountNumber(values.toAccountNumber);
    if (!lookupVerified || debouncedNumber !== trimmedTo || lookup.data === undefined) {
      setError("toAccountNumber", { message: "Verify the destination account first" });
      return;
    }
    if (lookup.data.accountId === values.fromAccountId) {
      setError("toAccountNumber", { message: "You can't transfer to the same account" });
      return;
    }
    setReview(values);
  });

  function buildRequest(values: TransferFormValues): TransferRequest | null {
    if (!lookupVerified || lookup.data === undefined) return null;
    return {
      fromAccountId: values.fromAccountId,
      toAccountId: lookup.data.accountId,
      amount: Number(values.amount),
    };
  }

  function closeReview(): void {
    setReview(null);
    setDialogError(null);
  }

  function confirmTransfer(): void {
    if (review === null) return;
    const request = buildRequest(review);
    if (request === null) {
      setDialogError({ type: "generic", message: "The destination account isn't verified yet." });
      return;
    }
    setDialogError(null);
    transfer.mutate(request, {
      onSuccess: (data) => {
        const currency = accounts.find((a) => a.accountId === request.fromAccountId)?.currency ?? "EGP";
        setResult({
          transactionId: data.transactionId,
          fromAccountId: request.fromAccountId,
          toAccountNumber: normalizeAccountNumber(review.toAccountNumber),
          amount: review.amount,
          currency,
        });
        closeReview();
        reset({ fromAccountId: initialFrom, toAccountNumber: "", amount: "" });
      },
      onError: (error) => {
        const outcome = mapTransferError(error);
        switch (outcome.type) {
          case "field":
            setError(outcome.field, { message: outcome.message });
            closeReview();
            break;
          case "forbidden":
            toast.error("That source account doesn't belong to you.");
            closeReview();
            break;
          case "conflict":
            // Safe to retry: a failed attempt commits nothing.
            setDialogError(outcome);
            break;
          case "network":
            setNetworkErrorFrom(request.fromAccountId);
            closeReview();
            break;
          case "generic":
            setDialogError(outcome);
            break;
        }
      },
    });
  }

  function startNewTransfer(): void {
    setResult(null);
    setNetworkErrorFrom(null);
    reset({ fromAccountId: initialFrom, toAccountNumber: "", amount: "" });
  }

  if (result !== null) {
    return (
      <div className="mx-auto max-w-xl space-y-6">
        <Card>
          <CardContent className="space-y-5 p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-md bg-success/10 text-success">
                <CheckCircle2 size={20} strokeWidth={ICON_STROKE} aria-hidden="true" />
              </span>
              <div>
                <h1 className="text-lg">Transfer complete</h1>
                <p className="text-sm text-muted-foreground">The money was sent successfully.</p>
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Amount sent</p>
              <Money
                value={result.amount}
                currency={result.currency}
                tone="debit"
                className="block text-[28px] font-medium leading-9"
              />
            </div>

            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">To account</p>
              <p className="font-mono text-sm tabular-nums">
                {formatAccountNumber(result.toAccountNumber)}
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Reference</p>
              <div className="flex items-center gap-1">
                <span className="font-mono text-xs tabular-nums">{result.transactionId}</span>
                <CopyButton value={result.transactionId} label="reference" />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <Button asChild>
                <Link to={`/accounts/${result.fromAccountId}`}>View transactions</Link>
              </Button>
              <Button variant="outline" onClick={startNewTransfer}>
                New transfer
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl leading-8">Transfer</h1>
        <p className="mt-1 text-sm text-muted-foreground">Send money to any account by its number.</p>
      </div>

      {networkErrorFrom !== null ? (
        <Alert variant="warning">
          <AlertTitle>Transfer status unknown</AlertTitle>
          <AlertDescription className="space-y-2">
            <p>
              We couldn't confirm whether the transfer went through. Check the account's transaction
              history before trying again.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <Link to={`/accounts/${networkErrorFrom}`}>View transactions</Link>
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setNetworkErrorFrom(null)}>
                Dismiss
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      ) : null}

      <Card className="max-w-xl">
        <CardContent className="p-5">
          <form onSubmit={onReview} noValidate className="space-y-4">
            <FormField id="fromAccountId" label="From account" error={errors.fromAccountId?.message}>
              {(controlProps) => (
                <Controller
                  name="fromAccountId"
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger {...controlProps}>
                        <SelectValue placeholder="Select an account" />
                      </SelectTrigger>
                      <SelectContent>
                        {accounts.map((account) => (
                          <SelectItem key={account.accountId} value={account.accountId}>
                            <span className="font-mono tabular-nums">
                              {formatAccountNumber(account.accountNumber)}
                            </span>
                            {" — "}
                            <Money value={account.balance} currency={account.currency} className="text-xs" />
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              )}
            </FormField>

            <FormField
              id="toAccountNumber"
              label="To account number"
              error={errors.toAccountNumber?.message}
              hint="The recipient's account number."
            >
              {(controlProps) => (
                <div className="space-y-1.5">
                  <Input
                    {...controlProps}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="e.g. 1000000001"
                    {...register("toAccountNumber")}
                  />
                  <LookupHint accountNumber={debouncedNumber} lookup={lookup} />
                </div>
              )}
            </FormField>

            <FormField
              id="amount"
              label="Amount"
              error={errors.amount?.message}
              hint={selectedSource ? `Available: ${formatScaledMoney(toScaled(selectedSource.balance), selectedSource.currency)}` : undefined}
            >
              {(controlProps) => (
                <Input
                  {...controlProps}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="0.00"
                  {...register("amount")}
                />
              )}
            </FormField>

            <div className="flex items-center gap-3 pt-2">
              <Button type="submit" disabled={transfer.isPending}>
                <Send size={16} strokeWidth={ICON_STROKE} aria-hidden="true" />
                Review transfer
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Dialog
        open={review !== null}
        onOpenChange={(open) => {
          // Keep the dialog open while the transfer is in flight so its result is never lost.
          if (!open && !transfer.isPending) closeReview();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Review transfer</DialogTitle>
            <DialogDescription>Check the details before confirming.</DialogDescription>
          </DialogHeader>

          {review !== null ? (
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">From</dt>
                <dd className="font-mono text-xs tabular-nums">
                  {formatAccountNumber(
                    accounts.find((a) => a.accountId === review.fromAccountId)?.accountNumber ?? "",
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">To</dt>
                <dd className="font-mono text-xs tabular-nums">
                  {formatAccountNumber(normalizeAccountNumber(review.toAccountNumber))}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">Amount</dt>
                <dd>
                  {(() => {
                    const currency =
                      accounts.find((a) => a.accountId === review.fromAccountId)?.currency ?? "EGP";
                    try {
                      return formatScaledMoney(toScaled(review.amount), currency);
                    } catch {
                      return review.amount;
                    }
                  })()}
                </dd>
              </div>
            </dl>
          ) : null}

          {dialogError !== null ? (
            dialogError.type === "conflict" ? (
              <Alert variant="warning">
                <AlertTitle>Transfer didn't go through</AlertTitle>
                <AlertDescription className="space-y-2">
                  <p>Another transfer was in progress. Nothing was sent — you can safely retry.</p>
                  <Button size="sm" variant="outline" onClick={confirmTransfer} disabled={transfer.isPending}>
                    Retry
                  </Button>
                </AlertDescription>
              </Alert>
            ) : dialogError.type === "generic" ? (
              <Alert variant="destructive">
                <AlertDescription>{dialogError.message}</AlertDescription>
              </Alert>
            ) : null
          ) : null}

          <DialogFooter>
            <Button variant="outline" onClick={closeReview} disabled={transfer.isPending}>
              Cancel
            </Button>
            <Button onClick={confirmTransfer} disabled={transfer.isPending || review === null}>
              {transfer.isPending ? "Transferring…" : "Confirm transfer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function TransferPage() {
  const accounts = useAccounts();
  const [searchParams] = useSearchParams();
  const fromParam = searchParams.get("from");

  if (accounts.isLoading) {
    return <TransferSkeleton />;
  }

  if (accounts.isError) {
    return (
      <div className="space-y-6">
        <ErrorState error={accounts.error} title="Couldn't load accounts" onRetry={() => void accounts.refetch()} />
      </div>
    );
  }

  const list = accounts.data ?? [];

  if (list.length === 0) {
    return (
      <EmptyState
        icon={Landmark}
        title="You need an account to transfer"
        description="Open an account first, then you can send money to any account number."
        action={
          <Button asChild>
            <Link to="/accounts">Open an account</Link>
          </Button>
        }
      />
    );
  }

  const initialFrom =
    fromParam !== null && list.some((a) => a.accountId === fromParam) ? fromParam : (list[0]?.accountId ?? "");

  return <TransferForm key={initialFrom} accounts={list} initialFrom={initialFrom} />;
}
