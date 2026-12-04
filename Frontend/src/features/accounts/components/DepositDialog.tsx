// filepath: src/features/accounts/components/DepositDialog.tsx
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { HandCoins } from "lucide-react";
import { toast } from "sonner";
import type { Account } from "@/api/types";
import { isApiError } from "@/api/errors";
import { FormField } from "@/components/FormField";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useDepositAccount } from "@/features/accounts/hooks";
import { formatAccountNumber } from "@/lib/format";
import { formatMoney, toScaled } from "@/lib/money";
import { ICON_STROKE } from "@/lib/constants";

const AMOUNT_PATTERN = /^\d{1,12}(\.\d{1,4})?$/;

const depositSchema = z.object({
  amount: z
    .string()
    .min(1, "Enter an amount")
    .regex(AMOUNT_PATTERN, "Use up to 12 digits with at most 4 decimal places")
    .refine((value) => {
      try {
        return toScaled(value) > 0n;
      } catch {
        return false;
      }
    }, "Amount must be greater than zero"),
});

type DepositValues = z.infer<typeof depositSchema>;

interface DepositDialogProps {
  account: Account;
  size?: "sm" | "default";
  className?: string;
}

export function DepositDialog({ account, size = "sm", className }: DepositDialogProps) {
  const [open, setOpen] = useState(false);
  const deposit = useDepositAccount();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DepositValues>({
    resolver: zodResolver(depositSchema),
    defaultValues: { amount: "" },
  });

  const onSubmit = handleSubmit((values) => {
    deposit.mutate(
      { accountId: account.accountId, amount: Number(values.amount) },
      {
        onSuccess: () => {
          toast.success(
            `Deposited ${formatMoney(Number(values.amount), account.currency)} to account ${formatAccountNumber(account.accountNumber)}.`,
          );
          setOpen(false);
          reset({ amount: "" });
        },
      },
    );
  });

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size={size}
        className={className}
        onClick={() => setOpen(true)}
      >
        <HandCoins size={14} strokeWidth={ICON_STROKE} aria-hidden="true" />
        Deposit
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deposit funds</DialogTitle>
            <DialogDescription>
              Add money to account{" "}
              <span className="font-mono tabular-nums">
                {formatAccountNumber(account.accountNumber)}
              </span>
              .
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <FormField id="deposit-amount" label="Amount" error={errors.amount?.message}>
              {(control) => (
                <Input
                  {...control}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="0.00"
                  autoFocus
                  {...register("amount")}
                />
              )}
            </FormField>

            {deposit.isError ? (
              <Alert variant="destructive">
                <AlertDescription>
                  {isApiError(deposit.error) ? deposit.error.message : "Deposit failed. Please try again."}
                </AlertDescription>
              </Alert>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={deposit.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={deposit.isPending}>
                {deposit.isPending ? "Depositing…" : "Deposit"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
