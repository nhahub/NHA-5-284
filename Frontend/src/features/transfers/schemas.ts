// filepath: src/features/transfers/schemas.ts
import { z } from "zod";
import type { Account } from "@/api/types";
import { toScaled } from "@/lib/money";

const AMOUNT_PATTERN = /^\d{1,12}(\.\d{1,4})?$/;
const ACCOUNT_NUMBER_MAX = 20;

export interface TransferFormValues {
  fromAccountId: string;
  toAccountNumber: string;
  amount: string;
}

// Balance is a UX check only; the backend is authoritative.
export function makeTransferSchema(accounts: readonly Account[]) {
  const accountIds = new Set(accounts.map((a) => a.accountId));
  const balanceById = new Map(accounts.map((a) => [a.accountId, a.balance] as const));

  return z
    .object({
      fromAccountId: z
        .string()
        .min(1, "Select a source account")
        .refine((id) => accountIds.has(id), "Select a source account"),
      toAccountNumber: z
        .string()
        .trim()
        .min(1, "Enter the destination account number")
        .max(ACCOUNT_NUMBER_MAX, "Account number is too long"),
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
    })
    .superRefine((values, ctx) => {
      const balance = balanceById.get(values.fromAccountId);
      if (balance === undefined) return;
      try {
        if (toScaled(values.amount) > toScaled(balance)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["amount"],
            message: "Amount exceeds the available balance",
          });
        }
      } catch {
        // Invalid amount format is already reported by the field checks.
      }
    });
}
